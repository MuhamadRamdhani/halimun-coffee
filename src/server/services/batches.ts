import { Prisma, type PrismaClient } from "@/generated/prisma/client";
import { currentRoastDate, roastDayNumber } from "@/lib/time";
import { batchSchema } from "@/lib/validation";

export const MAX_BATCHES_PER_DAY = 6;
const CAP_MESSAGE = `Demo limit: ${MAX_BATCHES_PER_DAY} batches per roast day. Use Reset demo data to start over.`;

// The schema's input side is the raw form strings
export type BatchFormInput = Parameters<typeof batchSchema.parse>[0];

export type LogBatchResult =
  | { ok: true; productName: string; roastedKg: number; stockKg: number }
  | { ok: false; fieldErrors?: Record<string, string>; message?: string };

const asDate = (date: string) => new Date(`${date}T00:00:00Z`);

// Kilograms are stored with one decimal, so Decimal keeps the arithmetic exact
const kg = (n: number) => new Prisma.Decimal(n.toFixed(1));

export async function logBatch(db: PrismaClient, raw: BatchFormInput, now: Date): Promise<LogBatchResult> {
  const parsed = batchSchema.safeParse(raw);
  if (!parsed.success) {
    const fieldErrors: Record<string, string> = {};
    for (const issue of parsed.error.issues) {
      const path = issue.path.join(".");
      if (!(path in fieldErrors)) fieldErrors[path] = issue.message;
    }
    return { ok: false, fieldErrors };
  }
  const data = parsed.data;
  const date = currentRoastDate(now);

  return db.$transaction(
    async (tx): Promise<LogBatchResult> => {
      // Serialise saves for the same roast day so the cap and the stock check cannot be raced
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${`batch:${date}`}))`;

      const product = await tx.product.findUnique({ where: { id: data.productId }, select: { id: true, name: true } });
      if (!product) return { ok: false, fieldErrors: { productId: "Choose a coffee from the list." } };

      await tx.roastDay.createMany({ data: [{ date: asDate(date), number: roastDayNumber(date) }], skipDuplicates: true });
      const count = await tx.roastBatch.count({ where: { roastDate: asDate(date) } });
      if (count >= MAX_BATCHES_PER_DAY) return { ok: false, message: CAP_MESSAGE };

      // Conditional decrement: it only applies while enough green coffee is left
      const taken = await tx.product.updateMany({
        where: { id: product.id, greenStockKg: { gte: kg(data.greenKg) } },
        data: { greenStockKg: { decrement: kg(data.greenKg) } },
      });
      if (taken.count !== 1) {
        const left = await tx.product.findUniqueOrThrow({ where: { id: product.id }, select: { greenStockKg: true } });
        return { ok: false, message: `Only ${left.greenStockKg.toFixed(1)} kg of green ${product.name} left.` };
      }

      await tx.roastBatch.create({
        data: {
          roastDate: asDate(date),
          productId: product.id,
          greenKg: kg(data.greenKg),
          roastedKg: kg(data.roastedKg),
          firstCrackSec: data.firstCrack,
          dropSec: data.drop,
          dropTempC: data.dropTemp,
          agtron: data.agtron,
          notes: (data.notes ?? "").trim(),
        },
      });
      const after = await tx.product.findUniqueOrThrow({ where: { id: product.id }, select: { greenStockKg: true } });
      return { ok: true, productName: product.name, roastedKg: data.roastedKg, stockKg: Number(after.greenStockKg) };
    },
    { timeout: 10_000, maxWait: 10_000 },
  );
}

export type BatchRow = {
  id: string;
  productId: string;
  name: string;
  greenKg: number;
  roastedKg: number;
  firstCrackSec: number;
  dropSec: number;
  dropTempC: number;
  agtron: number;
  notes: string;
};

export type BatchDay = { date: string; number: number; totalRoastedKg: number; batches: BatchRow[] };

// Days that have at least one batch, newest first; no limit returns all of them
export async function listBatchDays(db: PrismaClient, opts: { limit?: number }): Promise<BatchDay[]> {
  const days = await db.roastDay.findMany({
    where: { batches: { some: {} } },
    orderBy: { date: "desc" },
    take: opts.limit,
    include: {
      batches: { orderBy: [{ createdAt: "desc" }, { id: "desc" }], include: { product: { select: { name: true } } } },
    },
  });
  return days.map((d) => {
    const batches = d.batches.map((b) => ({
      id: b.id,
      productId: b.productId,
      name: b.product.name,
      greenKg: Number(b.greenKg),
      roastedKg: Number(b.roastedKg),
      firstCrackSec: b.firstCrackSec,
      dropSec: b.dropSec,
      dropTempC: b.dropTempC,
      agtron: b.agtron,
      notes: b.notes,
    }));
    const tenths = d.batches.reduce((sum, b) => sum + Math.round(Number(b.roastedKg) * 10), 0);
    return { date: d.date.toISOString().slice(0, 10), number: d.number, totalRoastedKg: tenths / 10, batches };
  });
}

// Used to decide whether the log needs a Show older link
export async function countBatchDays(db: PrismaClient): Promise<number> {
  return db.roastDay.count({ where: { batches: { some: {} } } });
}

// Pick the first origin without a batch today, so the form moves to the next coffee
export async function nextOriginId(db: PrismaClient, now: Date): Promise<string | null> {
  const date = currentRoastDate(now);
  const [products, done] = await Promise.all([
    db.product.findMany({ where: { active: true }, orderBy: { sortOrder: "asc" }, select: { id: true } }),
    db.roastBatch.findMany({ where: { roastDate: asDate(date) }, select: { productId: true } }),
  ]);
  const doneIds = new Set(done.map((b) => b.productId));
  return (products.find((p) => !doneIds.has(p.id)) ?? products[0])?.id ?? null;
}
