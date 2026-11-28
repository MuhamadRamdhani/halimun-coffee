import { beforeEach, describe, expect, it } from "vitest";
import { resetDemo } from "@/server/services/demo";
import { listAdminProducts, saveProduct } from "@/server/services/products";
import { getStoreData } from "@/server/services/store";
import { resetTestDb, testDb } from "./helpers";

const NOW = new Date("2026-12-01T03:00:00Z");
const LAST = "Keep at least one bean on sale so the store isn't empty.";

const form = (over: Partial<{ price250: string; price1000: string; notes: string; shelfKg: string; active: boolean }> = {}) => ({
  price250: "19",
  price1000: "64",
  notes: "Jasmine, stone fruit",
  shelfKg: "2",
  active: true,
  ...over,
});

beforeEach(async () => {
  await resetTestDb();
  await resetDemo(testDb, NOW);
});

describe("listAdminProducts", () => {
  it("lists every product including hidden ones", async () => {
    const all = await listAdminProducts(testDb);
    expect(all.map((p) => p.slug)).toEqual(["gayo", "kintamani", "toraja", "flores-bajawa"]);
    expect(all[3].active).toBe(false);
    expect(all[0]).toMatchObject({ name: "Gayo", greenStockKg: 18.5, price250Cents: expect.any(Number) });
  });
});

describe("saveProduct", () => {
  it("saves a price in cents and the store reads it", async () => {
    expect(await saveProduct(testDb, "gayo", form({ price250: "20" }))).toEqual({ ok: true });
    const stored = await testDb.product.findUniqueOrThrow({ where: { slug: "gayo" } });
    expect(stored.price250Cents).toBe(2000);
    const store = await getStoreData(testDb, NOW);
    expect(store.products.find((p) => p.slug === "gayo")?.price250Cents).toBe(2000);
  });

  it("removes a hidden product from the store", async () => {
    expect(await saveProduct(testDb, "gayo", form({ active: false }))).toEqual({ ok: true });
    const store = await getStoreData(testDb, NOW);
    expect(store.products.map((p) => p.slug)).toEqual(["kintamani", "toraja"]);
  });

  it("refuses to hide the last bean on sale", async () => {
    expect(await saveProduct(testDb, "gayo", form({ active: false }))).toEqual({ ok: true });
    expect(await saveProduct(testDb, "kintamani", form({ active: false }))).toEqual({ ok: true });
    expect(await saveProduct(testDb, "toraja", form({ active: false }))).toEqual({ ok: false, message: LAST });
    expect((await testDb.product.findUniqueOrThrow({ where: { slug: "toraja" } })).active).toBe(true);
  });

  it("lets two concurrent hides leave at least one bean on sale", async () => {
    await saveProduct(testDb, "gayo", form({ active: false }));
    const results = await Promise.all([
      saveProduct(testDb, "kintamani", form({ active: false })),
      saveProduct(testDb, "toraja", form({ active: false })),
    ]);
    expect(results.filter((r) => r.ok)).toHaveLength(1);
    expect(await testDb.product.count({ where: { active: true } })).toBe(1);
  });

  it("allows saving a hidden bean without changing its visibility", async () => {
    expect(await saveProduct(testDb, "flores-bajawa", form({ active: false, price250: "21" }))).toEqual({ ok: true });
  });

  it("validates prices per field", async () => {
    const res = await saveProduct(testDb, "gayo", form({ price250: "19", price1000: "15" }));
    expect(res).toEqual({ ok: false, fieldErrors: { price1000: "Should not be cheaper than 250 g." } });
    const bad = await saveProduct(testDb, "gayo", form({ price250: "4", notes: "x", shelfKg: "99" }));
    expect(bad).toMatchObject({
      ok: false,
      fieldErrors: { price250: expect.any(String), notes: expect.any(String), shelfKg: expect.any(String) },
    });
    expect((await testDb.product.findUniqueOrThrow({ where: { slug: "gayo" } })).price250Cents).not.toBe(400);
  });

  it("reports an unknown bean", async () => {
    expect(await saveProduct(testDb, "nope", form())).toMatchObject({ ok: false, message: expect.any(String) });
  });
});
