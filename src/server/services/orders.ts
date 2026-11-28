import { randomBytes } from "node:crypto";
import type { PrismaClient } from "@/generated/prisma/client";
import { orderTotals, type BagSize } from "@/lib/pricing";
import { checkoutSchema } from "@/lib/validation";
import { hitRateLimit } from "./rate-limit";

const LIMIT = 5;
const WINDOW_MS = 10 * 60_000;
const MAX_QTY = 10;

export type CreateOrderResult =
  | { ok: true; token: string; number: number }
  | { ok: false; error: "invalid"; message: string; fields?: Record<string, string> }
  | { ok: false; error: "unavailable"; message: string }
  | { ok: false; error: "rate_limited"; message: string; retryAfterSec: number };

// Thrown inside the transaction so the rate limit hit is rolled back with everything else
class UnavailableError extends Error {}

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

  try {
    return await db.$transaction(
      async (tx): Promise<CreateOrderResult> => {
        const limit = await hitRateLimit(tx, `checkout:${ctx.ip}`, LIMIT, WINDOW_MS, ctx.now);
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
        const created = await tx.order.create({
          data: {
            token: randomBytes(16).toString("base64url"),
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
      { timeout: 30_000, maxWait: 30_000 },
    );
  } catch (e) {
    if (e instanceof UnavailableError) return { ok: false, error: "unavailable", message: e.message };
    throw e;
  }
}
