import { describe, expect, it } from "vitest";
import {
  addDays,
  currentRoastDate,
  formatLongDate,
  formatShortDate,
  formatWibDateTime,
  isMondayWib,
  roastDayNumber,
  wibDate,
} from "@/lib/time";

describe("currentRoastDate", () => {
  it("returns today on Monday WIB", () => {
    expect(currentRoastDate(new Date("2026-11-30T03:00:00Z"))).toBe("2026-11-30");
  });
  it("returns next Monday on Tuesday", () => {
    expect(currentRoastDate(new Date("2026-12-01T03:00:00Z"))).toBe("2026-12-07");
  });
  it("returns the coming Monday late Sunday WIB", () => {
    expect(currentRoastDate(new Date("2026-11-29T16:30:00Z"))).toBe("2026-11-30");
  });
  it("treats 00:30 Monday WIB as Monday", () => {
    const d = new Date("2026-11-29T17:30:00Z");
    expect(currentRoastDate(d)).toBe("2026-11-30");
    expect(isMondayWib(d)).toBe(true);
    expect(wibDate(d)).toBe("2026-11-30");
  });
});

describe("roastDayNumber", () => {
  it("counts weeks from the epoch", () => {
    expect(roastDayNumber("2026-11-30")).toBe(47);
    expect(roastDayNumber("2026-01-12")).toBe(1);
  });
});

describe("addDays", () => {
  it("moves across weeks and years", () => {
    expect(addDays("2026-11-30", -7)).toBe("2026-11-23");
    expect(addDays("2026-12-28", 7)).toBe("2027-01-04");
  });
});

describe("formatters", () => {
  it("formats dates in English", () => {
    expect(formatShortDate("2026-12-07")).toBe("Mon 7 Dec");
    expect(formatLongDate("2026-11-30")).toBe("Monday 30 November 2026");
    expect(formatWibDateTime(new Date("2026-11-29T14:10:00Z"))).toBe("Sun 29 Nov, 21:10");
  });
});

describe("validation", () => {
  it("throws on invalid date strings", () => {
    expect(() => addDays("2026-13-01", 1)).toThrow(/Invalid date/);
    expect(() => addDays("2026-02-30", 1)).toThrow(/Invalid date/);
    expect(() => roastDayNumber("nope")).toThrow(/Invalid date/);
    expect(() => formatShortDate("2026/12/07")).toThrow(/Invalid date/);
    expect(() => formatLongDate("")).toThrow(/Invalid date/);
  });
});
