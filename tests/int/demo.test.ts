import { beforeEach, describe, expect, it } from "vitest";
import { resetDemo } from "@/server/services/demo";
import { resetTestDb, testDb } from "./helpers";

const NOW = new Date("2026-12-01T03:00:00Z");

async function counts() {
  return {
    products: await testDb.product.count(),
    inactive: await testDb.product.count({ where: { active: false } }),
    orders: await testDb.order.count(),
    newOrders: await testDb.order.count({ where: { status: "new" } }),
    days: await testDb.roastDay.count(),
    batches: await testDb.roastBatch.count(),
    users: await testDb.user.count(),
  };
}

describe("resetDemo", () => {
  beforeEach(async () => {
    await resetTestDb();
  });

  it("seeds the expected demo data", async () => {
    await resetDemo(testDb, NOW);
    const c = await counts();
    expect(c).toMatchObject({ products: 4, inactive: 1, orders: 15, newOrders: 9, days: 9, batches: 24 });

    const latest = await testDb.roastDay.findFirstOrThrow({ orderBy: { date: "desc" }, include: { batches: true } });
    expect(latest.date.toISOString().slice(0, 10)).toBe("2026-12-07");
    expect(latest.batches).toHaveLength(0);
  });

  it("dates new orders after the previous roast day and numbers them 1048-1062", async () => {
    await resetDemo(testDb, NOW);
    const startWib = new Date("2026-11-29T17:00:00Z");
    const fresh = await testDb.order.findMany({ where: { status: "new" } });
    for (const o of fresh) {
      expect(o.createdAt.getTime()).toBeGreaterThan(startWib.getTime());
      expect(o.createdAt.getTime()).toBeLessThan(NOW.getTime());
    }
    const numbers = (await testDb.order.findMany({ select: { number: true }, orderBy: { number: "asc" } })).map((o) => o.number);
    expect(numbers[0]).toBe(1048);
    expect(numbers[numbers.length - 1]).toBe(1062);

    const next = await testDb.order.create({
      data: {
        token: "next-token",
        source: "store",
        status: "new",
        name: "A",
        email: "a@b.co",
        address: "Street 1",
        city: "City",
        postalCode: "12345",
        subtotalCents: 0,
        shippingCents: 0,
        totalCents: 0,
      },
    });
    expect(next.number).toBe(1063);
  });

  it("clears rate limit hits", async () => {
    await testDb.rateLimitHit.create({ data: { key: "k" } });
    await resetDemo(testDb, NOW);
    expect(await testDb.rateLimitHit.count()).toBe(0);
  });

  it("is idempotent and keeps a single owner user", async () => {
    await resetDemo(testDb, NOW);
    const first = await counts();
    await resetDemo(testDb, NOW);
    expect(await counts()).toEqual(first);
    expect(first.users).toBe(1);
    expect(await testDb.demoMeta.count()).toBe(1);
  });
});

describe("resetDemo product ids", () => {
  it("keeps product ids stable across resets", async () => {
    await resetTestDb();
    await resetDemo(testDb, NOW);
    const first = (await testDb.product.findMany({ orderBy: { slug: "asc" } })).map((p) => p.id);
    await resetDemo(testDb, NOW);
    const second = (await testDb.product.findMany({ orderBy: { slug: "asc" } })).map((p) => p.id);
    expect(second).toEqual(first);
    expect(first).toContain("product-gayo");
  });
});
