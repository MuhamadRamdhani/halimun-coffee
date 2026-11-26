import { describe, expect, it } from "vitest";
import { formatMoney, parseDecimal, parseDollarsToCents } from "@/lib/money";

describe("money", () => {
  it("formats cents", () => {
    expect(formatMoney(1900)).toBe("$19");
    expect(formatMoney(1950)).toBe("$19.50");
  });
  it("parses dollars to exact cents", () => {
    expect(parseDollarsToCents("19")).toBe(1900);
    expect(parseDollarsToCents("19.5")).toBe(1950);
    expect(parseDollarsToCents("19,99")).toBe(1999);
    expect(parseDollarsToCents("19.99")).toBe(1999);
    expect(parseDollarsToCents("1.005")).toBe(101);
    expect(parseDollarsToCents("abc")).toBeNull();
    expect(parseDollarsToCents("")).toBeNull();
    expect(parseDollarsToCents("-5")).toBeNull();
  });
  it("parses decimals with comma", () => {
    expect(parseDecimal("12,5")).toBe(12.5);
    expect(parseDecimal("12")).toBe(12);
    expect(parseDecimal("x")).toBeNull();
    expect(parseDecimal("")).toBeNull();
  });
});
