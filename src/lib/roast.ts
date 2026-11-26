import { bagKg, type BagSize } from "./pricing";

// Typical weight loss from green to roasted coffee
export const LOSS = 0.16;

const round2 = (n: number) => Math.round(n * 100) / 100;

export function parseMmss(s: string): number | null {
  const m = /^(\d{1,2}):([0-5]\d)$/.exec(s.trim());
  return m ? Number(m[1]) * 60 + Number(m[2]) : null;
}

export function formatMmss(seconds: number): string {
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
}

export function weightLossPct(greenKg: number, roastedKg: number): number {
  return ((greenKg - roastedKg) / greenKg) * 100;
}

export function developmentSeconds(fcSec: number, dropSec: number): number {
  return dropSec - fcSec;
}

export function dtrPct(fcSec: number, dropSec: number): number {
  return (developmentSeconds(fcSec, dropSec) / dropSec) * 100;
}

export const isTypicalLoss = (pct: number) => pct >= 14 && pct <= 18;
export const isTypicalDtr = (pct: number) => pct >= 18 && pct <= 25;

export type PlanInput = {
  products: { id: string; name: string; greenStockKg: number; shelfKg: number }[];
  newOrderItems: { productId: string; size: BagSize; qty: number }[];
  batchesThisRoast: { productId: string; roastedKg: number }[];
};

export type PlanRow = {
  productId: string;
  name: string;
  forOrdersKg: number;
  shelfKg: number;
  targetKg: number;
  greenNeededKg: number;
  greenStockKg: number;
  short: boolean;
  shortByKg: number;
  doneKg: number;
};

export function roastPlan(input: PlanInput): PlanRow[] {
  return input.products.map((p) => {
    const forOrders = input.newOrderItems
      .filter((i) => i.productId === p.id)
      .reduce((sum, i) => sum + bagKg(i.size) * i.qty, 0);
    const target = forOrders + p.shelfKg;
    const greenNeeded = target / (1 - LOSS);
    const done = input.batchesThisRoast
      .filter((b) => b.productId === p.id)
      .reduce((sum, b) => sum + b.roastedKg, 0);
    const shortBy = Math.max(0, greenNeeded - p.greenStockKg);
    return {
      productId: p.id,
      name: p.name,
      forOrdersKg: round2(forOrders),
      shelfKg: p.shelfKg,
      targetKg: round2(target),
      greenNeededKg: round2(greenNeeded),
      greenStockKg: p.greenStockKg,
      short: shortBy > 0,
      shortByKg: round2(shortBy),
      doneKg: round2(done),
    };
  });
}
