import { randomBytes } from "node:crypto";
import bcrypt from "bcryptjs";
import type { PrismaClient } from "@/generated/prisma/client";
import { orderTotals } from "@/lib/pricing";
import { addDays, currentRoastDate, roastDayNumber } from "@/lib/time";
import { qualify, schemaOf } from "../prisma-client";
import { BATCH_TEMPLATES, PRODUCTS, SEED_ORDERS } from "../seed-data";

const HOUR = 3_600_000;
const DAY = 24 * HOUR;
const WIB_OFFSET = 7 * HOUR;

// UTC instant of a WIB calendar date at 00:00
const wibMidnight = (date: string) => new Date(`${date}T00:00:00Z`).getTime() - WIB_OFFSET;
const asDate = (date: string) => new Date(`${date}T00:00:00Z`);

export async function resetDemo(db: PrismaClient, now: Date): Promise<void> {
  // Resolve from the client up front, since tx inside the transaction is not registered
  const orderTable = qualify(schemaOf(db), "Order");
  const current = currentRoastDate(now);
  const previous = addDays(current, -7);
  const priorDays = Array.from({ length: 8 }, (_, i) => addDays(current, -7 * (8 - i)));

  const password = process.env.DEMO_PASSWORD || "roastday47";
  const passwordHash = await bcrypt.hash(password, 10);

  await db.$transaction(
    async (tx) => {
      // Serialise resets so a cron run and a button run cannot collide on the stable ids
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext('demo-reset'))`;
      // Delete in foreign-key order and keep User
      await tx.rateLimitHit.deleteMany();
      await tx.orderItem.deleteMany();
      await tx.order.deleteMany();
      await tx.roastBatch.deleteMany();
      await tx.roastDay.deleteMany();
      await tx.product.deleteMany();

      const products = new Map<string, string>();
      for (const p of PRODUCTS) {
        // Stable ids keep carts saved in browsers valid across the daily reset
        const row = await tx.product.create({ data: { id: `product-${p.slug}`, ...p } });
        products.set(p.slug, row.id);
      }
      const priceOf = (slug: string, size: 250 | 1000) => {
        const p = PRODUCTS.find((x) => x.slug === slug)!;
        return size === 250 ? p.price250Cents : p.price1000Cents;
      };

      // Eight prior roast days with three batches each, plus the empty current day
      for (const [i, date] of priorDays.entries()) {
        await tx.roastDay.create({ data: { date: asDate(date), number: roastDayNumber(date) } });
        for (const t of BATCH_TEMPLATES[i]) {
          await tx.roastBatch.create({
            data: {
              roastDate: asDate(date),
              productId: products.get(t.slug)!,
              greenKg: t.greenKg,
              roastedKg: t.roastedKg,
              firstCrackSec: t.firstCrackSec,
              dropSec: t.dropSec,
              dropTempC: t.dropTempC,
              agtron: t.agtron,
              notes: t.notes,
            },
          });
        }
      }
      await tx.roastDay.create({ data: { date: asDate(current), number: roastDayNumber(current) } });

      // New orders spread from just after the previous roast day to 15 minutes ago
      const newOrders = SEED_ORDERS.filter((o) => o.status === "new");
      const start = wibMidnight(previous) + HOUR;
      const end = now.getTime() - 15 * 60_000;
      const step = newOrders.length > 1 ? (end - start) / (newOrders.length - 1) : 0;

      for (const o of SEED_ORDERS) {
        const items = o.items.map((i) => ({
          productId: products.get(i.slug)!,
          size: i.size,
          qty: i.qty,
          unitCents: priceOf(i.slug, i.size),
        }));
        const totals = orderTotals(items);
        const createdAt =
          o.status === "new"
            ? new Date(end - newOrders.indexOf(o) * step)
            : new Date(wibMidnight(previous) - o.daysBeforeRoast! * DAY + (o.hour! * 60 + o.minute!) * 60_000);
        await tx.order.create({
          data: {
            number: o.number,
            token: randomBytes(16).toString("hex"),
            source: "seed",
            status: o.status,
            name: o.name,
            email: `${o.name.toLowerCase().replace(/[^a-z]+/g, ".")}@example.com`,
            address: o.address,
            city: o.city,
            postalCode: "40111",
            subtotalCents: totals.subtotal,
            shippingCents: totals.shipping,
            totalCents: totals.total,
            createdAt,
            items: { create: items },
          },
        });
      }

      // Next order gets max(number) + 1
      const max = Math.max(...SEED_ORDERS.map((o) => o.number));
      await tx.$queryRawUnsafe(
        `SELECT setval(pg_get_serial_sequence('${orderTable}', 'number'), ${max}, true)`,
      );

      await tx.user.upsert({
        where: { email: "owner@halimun.demo" },
        update: { passwordHash },
        create: { email: "owner@halimun.demo", passwordHash },
      });
      await tx.demoMeta.upsert({
        where: { id: 1 },
        update: { lastResetAt: now },
        create: { id: 1, lastResetAt: now },
      });
    },
    { timeout: 30_000, maxWait: 30_000 },
  );
}

const RESET_COOLDOWN_MS = 5 * 60_000;

export type GuardedResetResult = { ok: true } | { ok: false; retryAfterSec: number };

// The claim is one conditional upsert, so two simultaneous resets cannot both pass the window
export async function resetDemoGuarded(db: PrismaClient, now: Date): Promise<GuardedResetResult> {
  const table = qualify(schemaOf(db), "DemoMeta");
  const cutoff = new Date(now.getTime() - RESET_COOLDOWN_MS);
  const claimed = await db.$queryRawUnsafe<{ id: number }[]>(
    `INSERT INTO ${table} ("id", "lastResetAt") VALUES (1, $1::timestamp)
     ON CONFLICT ("id") DO UPDATE SET "lastResetAt" = EXCLUDED."lastResetAt"
     WHERE ${table}."lastResetAt" <= $2::timestamp
     RETURNING "id"`,
    now.toISOString(),
    cutoff.toISOString(),
  );

  if (claimed.length === 0) {
    const meta = await db.demoMeta.findUnique({ where: { id: 1 } });
    const last = meta?.lastResetAt.getTime() ?? now.getTime();
    const left = Math.ceil((last + RESET_COOLDOWN_MS - now.getTime()) / 1000);
    return { ok: false, retryAfterSec: Math.min(300, Math.max(1, left)) };
  }

  try {
    await resetDemo(db, now);
  } catch (e) {
    // Release the claim so a failed reset can be retried right away
    await db.demoMeta.update({ where: { id: 1 }, data: { lastResetAt: new Date(0) } });
    throw e;
  }
  return { ok: true };
}
