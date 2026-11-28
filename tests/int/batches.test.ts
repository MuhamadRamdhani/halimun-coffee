import { beforeEach, describe, expect, it } from "vitest";
import { listBatchDays, logBatch } from "@/server/services/batches";
import { resetDemo } from "@/server/services/demo";
import { resetTestDb, testDb } from "./helpers";

// Tuesday 1 Dec 2026, so the current roast day is Monday 7 Dec
const NOW = new Date("2026-12-01T03:00:00Z");
const CAP = "Demo limit: 6 batches per roast day. Use Reset demo data to start over.";

const ids: Record<string, string> = {};

const input = (slug: string, over: Partial<Record<string, string>> = {}) => ({
  productId: ids[slug],
  greenKg: "12",
  roastedKg: "10.1",
  firstCrack: "8:40",
  drop: "10:45",
  dropTemp: "207",
  agtron: "58",
  notes: "",
  ...over,
});

const stock = async (slug: string) => (await testDb.product.findUniqueOrThrow({ where: { slug } })).greenStockKg.toString();

beforeEach(async () => {
  await resetTestDb();
  await resetDemo(testDb, NOW);
  for (const p of await testDb.product.findMany()) ids[p.slug] = p.id;
});

describe("logBatch", () => {
  it("saves a batch on the current roast day and decrements stock exactly", async () => {
    expect(await stock("gayo")).toBe("18.5");
    const res = await logBatch(testDb, input("gayo"), NOW);
    expect(res).toMatchObject({ ok: true });
    expect(await stock("gayo")).toBe("6.5");
    const day = await testDb.roastDay.findUniqueOrThrow({ where: { date: new Date("2026-12-07T00:00:00Z") }, include: { batches: true } });
    expect(day.number).toBe(48);
    expect(day.batches).toHaveLength(1);
    expect(day.batches[0]).toMatchObject({ firstCrackSec: 520, dropSec: 645, dropTempC: 207, agtron: 58 });
    expect(day.batches[0].roastedKg.toString()).toBe("10.1");
  });

  it("creates the roast day when it does not exist", async () => {
    await testDb.roastDay.deleteMany({ where: { date: new Date("2026-12-07T00:00:00Z") } });
    expect(await logBatch(testDb, input("toraja", { greenKg: "5", roastedKg: "4.2" }), NOW)).toMatchObject({ ok: true });
    expect(await testDb.roastDay.count({ where: { date: new Date("2026-12-07T00:00:00Z") } })).toBe(1);
  });

  it("rejects green above the stock without changing anything", async () => {
    const res = await logBatch(testDb, input("kintamani", { greenKg: "7", roastedKg: "5.9" }), NOW);
    expect(res).toEqual({ ok: false, message: "Only 6.0 kg of green Kintamani left." });
    expect(await stock("kintamani")).toBe("6");
    expect(await testDb.roastBatch.count({ where: { roastDate: new Date("2026-12-07T00:00:00Z") } })).toBe(0);
  });

  it("rejects the seventh batch of a roast day", async () => {
    for (let i = 0; i < 6; i++) {
      expect(await logBatch(testDb, input("gayo", { greenKg: "1", roastedKg: "0.8" }), NOW)).toMatchObject({ ok: true });
    }
    expect(await logBatch(testDb, input("gayo", { greenKg: "1", roastedKg: "0.8" }), NOW)).toEqual({ ok: false, message: CAP });
    expect(await stock("gayo")).toBe("12.5");
  });

  it("returns per-field errors from the schema", async () => {
    const res = await logBatch(testDb, input("gayo", { roastedKg: "12.5" }), NOW);
    expect(res).toMatchObject({ ok: false, fieldErrors: { roastedKg: "Must be less than the green weight." } });
    expect(await stock("gayo")).toBe("18.5");
  });

  it("rejects an unknown product", async () => {
    expect(await logBatch(testDb, input("gayo", { productId: "nope" }), NOW)).toMatchObject({ ok: false });
  });

  it("never overdraws stock under concurrent saves", async () => {
    // Stock is 18.5, so only one of two 12 kg batches fits
    const results = await Promise.all([logBatch(testDb, input("gayo"), NOW), logBatch(testDb, input("gayo"), NOW)]);
    expect(results.filter((r) => r.ok)).toHaveLength(1);
    expect(await stock("gayo")).toBe("6.5");
    expect(await testDb.roastBatch.count({ where: { roastDate: new Date("2026-12-07T00:00:00Z") } })).toBe(1);
  });

  it("never exceeds the cap under concurrent saves", async () => {
    for (let i = 0; i < 5; i++) await logBatch(testDb, input("gayo", { greenKg: "1", roastedKg: "0.8" }), NOW);
    const results = await Promise.all(
      Array.from({ length: 4 }, () => logBatch(testDb, input("gayo", { greenKg: "1", roastedKg: "0.8" }), NOW)),
    );
    expect(results.filter((r) => r.ok)).toHaveLength(1);
    expect(await testDb.roastBatch.count({ where: { roastDate: new Date("2026-12-07T00:00:00Z") } })).toBe(6);
  });
});

describe("listBatchDays", () => {
  it("returns days with batches newest first, honouring the limit", async () => {
    await logBatch(testDb, input("gayo", { greenKg: "5", roastedKg: "4.2", notes: "sweet" }), NOW);
    const three = await listBatchDays(testDb, { limit: 3 });
    expect(three).toHaveLength(3);
    expect(three[0]).toMatchObject({ date: "2026-12-07", number: 48 });
    expect(three[0].totalRoastedKg).toBeCloseTo(4.2, 5);
    expect(three[0].batches[0]).toMatchObject({ name: "Gayo", greenKg: 5, roastedKg: 4.2, notes: "sweet" });
    expect(three[1].date).toBe("2026-11-30");
    const all = await listBatchDays(testDb, {});
    expect(all).toHaveLength(9);
    expect(all[8].date).toBe("2026-10-12");
  });
});
