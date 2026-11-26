import { beforeAll, describe, expect, it } from "vitest";
import { resetDemo } from "@/server/services/demo";
import { getStoreData } from "@/server/services/store";
import { resetTestDb, testDb } from "./helpers";

describe("getStoreData", () => {
  beforeAll(async () => {
    await resetTestDb();
    await resetDemo(testDb, new Date("2026-12-01T03:00:00Z"));
  });

  it("returns active products and the next roast day", async () => {
    const data = await getStoreData(testDb, new Date("2026-12-01T03:00:00Z"));
    expect(data.products.map((p) => p.slug)).toEqual(["gayo", "kintamani", "toraja"]);
    expect(data.products.map((p) => p.sortOrder)).toEqual([1, 2, 3]);
    expect(data.roastDate).toBe("2026-12-07");
    expect(data.roastDayNumber).toBe(48);
    expect(data.isRoastDay).toBe(false);
  });

  it("flags roast day on Monday WIB", async () => {
    const data = await getStoreData(testDb, new Date("2026-11-30T03:00:00Z"));
    expect(data.isRoastDay).toBe(true);
    expect(data.roastDate).toBe("2026-11-30");
  });
});
