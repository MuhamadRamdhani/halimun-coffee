import { describe, expect, it } from "vitest";
import {
  developmentSeconds,
  dtrPct,
  formatMmss,
  isTypicalDtr,
  isTypicalLoss,
  parseMmss,
  roastPlan,
  weightLossPct,
} from "@/lib/roast";

describe("roast math", () => {
  it("computes loss and DTR", () => {
    expect(weightLossPct(12, 10.1)).toBeCloseTo(15.83, 2);
    expect(dtrPct(parseMmss("8:40")!, parseMmss("10:45")!)).toBeCloseTo(19.38, 2);
    expect(developmentSeconds(520, 645)).toBe(125);
  });
  it("parses and formats mm:ss", () => {
    expect(formatMmss(125)).toBe("2:05");
    expect(parseMmss("8:40")).toBe(520);
    expect(parseMmss("8:60")).toBeNull();
    expect(parseMmss("abc")).toBeNull();
  });
  it("flags typical ranges inclusively", () => {
    expect(isTypicalLoss(14)).toBe(true);
    expect(isTypicalLoss(18)).toBe(true);
    expect(isTypicalLoss(18.1)).toBe(false);
    expect(isTypicalDtr(18)).toBe(true);
    expect(isTypicalDtr(25)).toBe(true);
    expect(isTypicalDtr(17.9)).toBe(false);
  });
});

describe("roastPlan", () => {
  const products = [
    { id: "gayo", name: "Gayo", greenStockKg: 18.5, shelfKg: 7 },
    { id: "kin", name: "Kintamani", greenStockKg: 6.0, shelfKg: 5 },
  ];
  const newOrderItems = [
    { productId: "gayo", size: 250 as const, qty: 2 },
    { productId: "gayo", size: 250 as const, qty: 1 },
    { productId: "gayo", size: 1000 as const, qty: 1 },
    { productId: "gayo", size: 250 as const, qty: 1 },
    { productId: "gayo", size: 250 as const, qty: 3 },
    { productId: "kin", size: 1000 as const, qty: 1 },
    { productId: "kin", size: 250 as const, qty: 2 },
    { productId: "kin", size: 250 as const, qty: 1 },
    { productId: "kin", size: 250 as const, qty: 1 },
  ];
  const batchesThisRoast = [
    { productId: "gayo", roastedKg: 5 },
    { productId: "gayo", roastedKg: 2.5 },
    { productId: "kin", roastedKg: 1 },
  ];
  const rows = roastPlan({ products, newOrderItems, batchesThisRoast });

  it("plans the well-stocked product", () => {
    const g = rows[0];
    expect(g.forOrdersKg).toBe(2.75);
    expect(g.targetKg).toBe(9.75);
    expect(g.greenNeededKg).toBeCloseTo(11.61, 2);
    expect(g.short).toBe(false);
    expect(g.shortByKg).toBe(0);
    expect(g.doneKg).toBe(7.5);
  });
  it("flags a short product", () => {
    const k = rows[1];
    expect(k.targetKg).toBe(7);
    expect(k.short).toBe(true);
    expect(k.shortByKg).toBeCloseTo(2.33, 2);
    expect(k.doneKg).toBe(1);
  });
});
