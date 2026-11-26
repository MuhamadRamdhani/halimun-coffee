import { describe, expect, it } from "vitest";
import { bagKg, orderTotals } from "@/lib/pricing";

describe("pricing", () => {
  it("charges shipping under two bags", () => {
    expect(orderTotals([{ size: 250, qty: 1, unitCents: 1900 }])).toEqual({
      subtotal: 1900,
      shipping: 400,
      total: 2300,
      bags: 1,
    });
  });
  it("ships free from two bags", () => {
    expect(orderTotals([{ size: 250, qty: 2, unitCents: 1900 }])).toEqual({
      subtotal: 3800,
      shipping: 0,
      total: 3800,
      bags: 2,
    });
  });
  it("maps bag size to kg", () => {
    expect(bagKg(250)).toBe(0.25);
    expect(bagKg(1000)).toBe(1);
  });
});
