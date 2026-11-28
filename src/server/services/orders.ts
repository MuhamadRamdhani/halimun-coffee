import { randomBytes } from "node:crypto";
import { Prisma, type PrismaClient } from "@/generated/prisma/client";
import { hashIp } from "@/lib/keys";
import { orderTotals, type BagSize } from "@/lib/pricing";
import { maskAddress, maskEmail } from "@/lib/mask";
import { isOneStep, ORDER_STATUSES, type OrderStatus } from "@/lib/status";
import { checkoutSchema } from "@/lib/validation";
import { hitRateLimit } from "./rate-limit";

const LIMIT = 5;
const WINDOW_MS = 10 * 60_000;
const MAX_QTY = 10;

export type CreateOrderResult =
  | { ok: true; token: string; number: number }
  | { ok: false; error: "invalid"; message: string; fields?: Record<string, string> }
  | { ok: false; error: "unavailable"; message: string }
  | { ok: false; error: "price_changed"; message: string }
  | { ok: false; error: "rate_limited"; message: string; retryAfterSec: number };

// Thrown inside the transaction so the rate limit hit is rolled back with everything else
class UnavailableError extends Error {}
class PriceChangedError extends Error {}

const limiterKey = (ip: string) => `checkout:${hashIp(ip)}`;

// Trim every string and lowercase the email before validation
function normalise(input: unknown): unknown {
  if (!input || typeof input !== "object") return input;
  const src = input as Record<string, unknown>;
  const out: Record<string, unknown> = {};
  for (const key of ["name", "email", "address", "city", "postalCode", "notes"]) {
    const v = src[key];
    out[key] = typeof v === "string" ? v.trim() : v;
  }
  if (typeof out.email === "string") out.email = out.email.toLowerCase();
  if (out.notes === "") delete out.notes;
  if (typeof src.idempotencyKey === "string" && src.idempotencyKey.trim()) out.idempotencyKey = src.idempotencyKey.trim();
  if (typeof src.expectedTotalCents === "number") out.expectedTotalCents = src.expectedTotalCents;
  out.items = src.items;
  return out;
}

// Order of checks: validate, then rate limit, then price from the DB, then write.
// The hit and the order share one transaction, so an unavailable product consumes no slot.
export async function createOrder(
  db: PrismaClient,
  input: unknown,
  ctx: { ip: string; now: Date },
): Promise<CreateOrderResult> {
  const parsed = checkoutSchema.safeParse(normalise(input));
  if (!parsed.success) {
    const fields: Record<string, string> = {};
    for (const issue of parsed.error.issues) {
      const path = issue.path.join(".");
      if (!(path in fields)) fields[path] = issue.message;
    }
    return { ok: false, error: "invalid", message: "Please check your details and try again.", fields };
  }
  const data = parsed.data;

  // Merge duplicate product and size lines, then cap each at 10 bags
  const merged = new Map<string, { productId: string; size: BagSize; qty: number }>();
  for (const item of data.items) {
    const k = `${item.productId}:${item.size}`;
    const cur = merged.get(k);
    if (cur) cur.qty += item.qty;
    else merged.set(k, { productId: item.productId, size: item.size, qty: item.qty });
  }
  const lines = [...merged.values()];
  if (lines.some((l) => l.qty > MAX_QTY)) {
    return { ok: false, error: "invalid", message: "You can order up to 10 bags of each size." };
  }

  const key = data.idempotencyKey;
  const existing = async (): Promise<CreateOrderResult | null> => {
    if (!key) return null;
    const found = await db.order.findUnique({ where: { idempotencyKey: key }, select: { token: true, number: true } });
    return found ? { ok: true, token: found.token, number: found.number } : null;
  };

  // A repeated key returns the first order and uses no rate limit slot
  const repeat = await existing();
  if (repeat) return repeat;

  try {
    return await db.$transaction(
      async (tx): Promise<CreateOrderResult> => {
        const limit = await hitRateLimit(tx, limiterKey(ctx.ip), LIMIT, WINDOW_MS, ctx.now);
        if (!limit.ok) {
          const minutes = Math.ceil(limit.retryAfterSec / 60);
          return {
            ok: false,
            error: "rate_limited",
            message: `Too many orders from this connection. Please try again in ${minutes} ${minutes === 1 ? "minute" : "minutes"}.`,
            retryAfterSec: limit.retryAfterSec,
          };
        }

        const products = await tx.product.findMany({ where: { id: { in: lines.map((l) => l.productId) } } });
        const byId = new Map(products.map((p) => [p.id, p]));
        const priced = lines.map((l) => {
          const p = byId.get(l.productId);
          if (!p || !p.active) {
            const name = p ? p.name : "This coffee";
            throw new UnavailableError(`${name} is no longer available. Remove it from your bag to continue.`);
          }
          return { ...l, unitCents: l.size === 250 ? p.price250Cents : p.price1000Cents };
        });

        const totals = orderTotals(priced);
        // The customer saw a different total, so roll everything back, including the rate limit hit
        if (data.expectedTotalCents !== undefined && data.expectedTotalCents !== totals.total) {
          throw new PriceChangedError();
        }
        const created = await tx.order.create({
          data: {
            token: randomBytes(16).toString("base64url"),
            idempotencyKey: key ?? null,
            source: "store",
            status: "new",
            name: data.name,
            email: data.email,
            address: data.address,
            city: data.city,
            postalCode: data.postalCode,
            notes: data.notes ? data.notes : null,
            subtotalCents: totals.subtotal,
            shippingCents: totals.shipping,
            totalCents: totals.total,
            createdAt: ctx.now,
            items: { create: priced },
          },
          select: { token: true, number: true },
        });
        return { ok: true, token: created.token, number: created.number };
      },
      // Short limits so a flood cannot hold pool connections for long
      { timeout: 10_000, maxWait: 5_000 },
    );
  } catch (e) {
    if (e instanceof UnavailableError) return { ok: false, error: "unavailable", message: e.message };
    if (e instanceof PriceChangedError) {
      return { ok: false, error: "price_changed", message: "Prices changed since you opened checkout. Please review your order." };
    }
    // A concurrent request with the same key won the race, so return its order
    if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002") {
      const won = await existing();
      if (won) return won;
    }
    throw e;
  }
}

export type AdminOrderRow = {
  number: number;
  name: string;
  city: string;
  email: string;
  address: string;
  source: "seed" | "store";
  status: OrderStatus;
  totalCents: number;
  subtotalCents: number;
  shippingCents: number;
  createdAt: Date;
  items: { name: string; size: number; qty: number; unitCents: number }[];
};

const adminSelect = {
  number: true,
  name: true,
  city: true,
  email: true,
  address: true,
  source: true,
  status: true,
  totalCents: true,
  subtotalCents: true,
  shippingCents: true,
  createdAt: true,
  items: { orderBy: { id: "asc" }, select: { size: true, qty: true, unitCents: true, product: { select: { name: true } } } },
} satisfies Prisma.OrderSelect;

type AdminRaw = Prisma.OrderGetPayload<{ select: typeof adminSelect }>;

// Store customers are real people, so their contact details are masked before leaving the server
function toAdminRow(o: AdminRaw): AdminOrderRow {
  const store = o.source === "store";
  const { items, ...rest } = o;
  return {
    ...rest,
    email: store ? maskEmail(o.email) : o.email,
    address: store ? maskAddress(o.city) : o.address,
    items: items.map((i) => ({ name: i.product.name, size: i.size, qty: i.qty, unitCents: i.unitCents })),
  };
}

export async function listOrders(db: PrismaClient, opts: { status?: OrderStatus; q?: string }): Promise<AdminOrderRow[]> {
  const q = opts.q?.trim();
  const where: Prisma.OrderWhereInput = {};
  if (opts.status) where.status = opts.status;
  if (q) {
    const num = /^(?:hlm-)?(\d{1,9})$/i.exec(q);
    where.OR = [
      ...(num ? [{ number: Number(num[1]) }] : []),
      { name: { contains: q, mode: "insensitive" } },
      { city: { contains: q, mode: "insensitive" } },
    ];
  }
  const rows = await db.order.findMany({ where, orderBy: [{ createdAt: "desc" }, { number: "desc" }], select: adminSelect });
  return rows.map(toAdminRow);
}

export async function getAdminOrder(db: PrismaClient, number: number): Promise<AdminOrderRow | null> {
  const row = await db.order.findUnique({ where: { number }, select: adminSelect });
  return row ? toAdminRow(row) : null;
}

export async function orderStatusCounts(db: PrismaClient): Promise<Record<OrderStatus, number>> {
  const counts = Object.fromEntries(ORDER_STATUSES.map((s) => [s, 0])) as Record<OrderStatus, number>;
  for (const g of await db.order.groupBy({ by: ["status"], _count: { _all: true } })) counts[g.status] = g._count._all;
  return counts;
}

export type MoveResult = { ok: true; status: OrderStatus } | { ok: false; message: string };

const STALE_MESSAGE = "This order changed in another tab. Refresh to see its current status.";
const GONE_MESSAGE = "This order no longer exists. Demo data may have been reset.";

// One conditional update, so two tabs moving the same order cannot both win
export async function moveOrder(db: PrismaClient, number: number, from: OrderStatus, to: OrderStatus): Promise<MoveResult> {
  if (!isOneStep(from, to)) return { ok: false, message: "An order can only move one step at a time." };
  const { count } = await db.order.updateMany({ where: { number, status: from }, data: { status: to } });
  if (count === 1) return { ok: true, status: to };
  const exists = await db.order.findUnique({ where: { number }, select: { id: true } });
  return { ok: false, message: exists ? STALE_MESSAGE : GONE_MESSAGE };
}
