import type { PrismaClient } from "@/generated/prisma/client";
import type { BagSize } from "@/lib/pricing";
import { roastPlan, type PlanRow } from "@/lib/roast";
import { ORDER_STATUSES, type OrderStatus } from "@/lib/status";
import { addDays, currentRoastDate, isMondayWib, roastDayNumber } from "@/lib/time";

export type Overview = {
  roastDate: string;
  roastDayNumber: number;
  isRoastDay: boolean;
  waitingCount: number;
  waitingValueCents: number;
  plan: PlanRow[];
  statusCounts: Record<OrderStatus, number>;
  weeks: { date: string; roastedKg: number }[];
  currentRoastedKg: number;
  currentTargetKg: number;
  batchesThisRoast: number;
  latest: { number: number; name: string; totalCents: number; status: OrderStatus; itemsText: string }[];
};

const asDate = (date: string) => new Date(`${date}T00:00:00Z`);
const sizeText = (size: number) => (size === 1000 ? "1 kg" : "250 g");
const round2 = (n: number) => Math.round(n * 100) / 100;

export async function getOverview(db: PrismaClient, now: Date): Promise<Overview> {
  const roastDate = currentRoastDate(now);
  const weekDates = Array.from({ length: 8 }, (_, i) => addDays(roastDate, -7 * (8 - i)));

  const [products, waiting, grouped, batches, history, latestRows] = await Promise.all([
    db.product.findMany({ where: { active: true }, orderBy: { sortOrder: "asc" } }),
    db.order.findMany({
      where: { status: "new" },
      select: { totalCents: true, items: { select: { productId: true, size: true, qty: true } } },
    }),
    db.order.groupBy({ by: ["status"], _count: { _all: true } }),
    db.roastBatch.findMany({ where: { roastDate: asDate(roastDate) }, select: { productId: true, roastedKg: true } }),
    db.roastBatch.findMany({
      where: { roastDate: { in: weekDates.map(asDate) } },
      select: { roastDate: true, roastedKg: true },
    }),
    db.order.findMany({
      orderBy: [{ createdAt: "desc" }, { number: "desc" }],
      take: 5,
      select: {
        number: true,
        name: true,
        totalCents: true,
        status: true,
        items: {
          orderBy: { id: "asc" },
          select: { size: true, qty: true, product: { select: { name: true } } },
        },
      },
    }),
  ]);

  const batchRows = batches.map((b) => ({ productId: b.productId, roastedKg: Number(b.roastedKg) }));
  const plan = roastPlan({
    products: products.map((p) => ({
      id: p.id,
      name: p.name,
      greenStockKg: Number(p.greenStockKg),
      shelfKg: Number(p.shelfKg),
    })),
    newOrderItems: waiting.flatMap((o) => o.items.map((i) => ({ productId: i.productId, size: i.size as BagSize, qty: i.qty }))),
    batchesThisRoast: batchRows,
  });

  const statusCounts = Object.fromEntries(ORDER_STATUSES.map((s) => [s, 0])) as Record<OrderStatus, number>;
  for (const g of grouped) statusCounts[g.status] = g._count._all;

  const kgByDate = new Map<string, number>();
  for (const b of history) {
    const key = b.roastDate.toISOString().slice(0, 10);
    kgByDate.set(key, (kgByDate.get(key) ?? 0) + Number(b.roastedKg));
  }

  return {
    roastDate,
    roastDayNumber: roastDayNumber(roastDate),
    isRoastDay: isMondayWib(now),
    waitingCount: waiting.length,
    waitingValueCents: waiting.reduce((sum, o) => sum + o.totalCents, 0),
    plan,
    statusCounts,
    weeks: weekDates.map((date) => ({ date, roastedKg: round2(kgByDate.get(date) ?? 0) })),
    currentRoastedKg: round2(batchRows.reduce((sum, b) => sum + b.roastedKg, 0)),
    currentTargetKg: round2(plan.reduce((sum, p) => sum + p.targetKg, 0)),
    batchesThisRoast: batchRows.length,
    latest: latestRows.map((o) => ({
      number: o.number,
      name: o.name,
      totalCents: o.totalCents,
      status: o.status,
      itemsText: o.items.map((i) => `${i.qty}× ${i.product.name} ${sizeText(i.size)}`).join(", "),
    })),
  };
}
