import { beforeAll, describe, expect, it } from "vitest";
import { resetDemo } from "@/server/services/demo";
import { getOverview } from "@/server/services/overview";
import { resetTestDb, testDb } from "./helpers";

// Tuesday 1 Dec 2026 10:00 WIB, the day after roast day 47
const NOW = new Date("2026-12-01T03:00:00Z");

describe("getOverview", () => {
  beforeAll(async () => {
    await resetTestDb();
    await resetDemo(testDb, NOW);
  });

  it("summarises the waiting orders and the roast plan", async () => {
    const o = await getOverview(testDb, NOW);
    expect(o.roastDate).toBe("2026-12-07");
    expect(o.roastDayNumber).toBe(48);
    expect(o.isRoastDay).toBe(false);
    expect(o.waitingCount).toBe(9);
    expect(o.waitingValueCents).toBeGreaterThan(0);
    expect(o.plan).toHaveLength(3);
    expect(o.plan.find((p) => p.name.toLowerCase().includes("kintamani"))?.short).toBe(true);
    expect(o.currentTargetKg).toBeCloseTo(o.plan.reduce((s, p) => s + p.targetKg, 0), 5);
    expect(o.currentRoastedKg).toBe(0);
    expect(o.batchesThisRoast).toBe(0);
  });

  it("counts every status and returns eight weeks oldest first", async () => {
    const o = await getOverview(testDb, NOW);
    expect(o.statusCounts).toEqual({ new: 9, roasting: 2, packed: 1, shipped: 3 });
    expect(o.weeks).toHaveLength(8);
    expect(o.weeks[0].date).toBe("2026-10-12");
    expect(o.weeks[7].date).toBe("2026-11-30");
    expect(o.weeks.every((w) => typeof w.roastedKg === "number" && w.roastedKg > 0)).toBe(true);
  });

  it("lists the five newest orders", async () => {
    const o = await getOverview(testDb, NOW);
    expect(o.latest).toHaveLength(5);
    const numbers = o.latest.map((l) => l.number);
    expect([...numbers].sort((a, b) => b - a)).toEqual(numbers);
    expect(o.latest[0]).toMatchObject({ status: expect.any(String), totalCents: expect.any(Number) });
    expect(o.latest[0].itemsText).toMatch(/^\d+× .+ (1 kg|250 g)/);
  });

  it("treats Monday as roast day and counts batches on it", async () => {
    const monday = new Date("2026-11-30T03:00:00Z");
    const o = await getOverview(testDb, monday);
    expect(o.isRoastDay).toBe(true);
    expect(o.roastDate).toBe("2026-11-30");
    expect(o.roastDayNumber).toBe(47);
    expect(o.batchesThisRoast).toBe(3);
    expect(o.currentRoastedKg).toBeGreaterThan(0);
    expect(o.weeks[7].date).toBe("2026-11-23");
  });
});
