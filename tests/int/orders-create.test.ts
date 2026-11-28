import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { createOrder } from "@/server/services/orders";
import { hitRateLimit } from "@/server/services/rate-limit";
import { resetDemo } from "@/server/services/demo";
import { resetTestDb, testDb } from "./helpers";

const NOW = new Date("2026-12-01T03:00:00Z");
const ids: Record<string, string> = {};

const customer = {
  name: "  Rina Hartono ",
  email: " Rina@Example.COM ",
  address: "Jl. Dago 112",
  city: "Bandung",
  postalCode: "40135",
};

const line = (slug: string, size: 250 | 1000, qty: number) => ({ productId: ids[slug], size, qty });
const order = (items: unknown[], ip = "1.1.1.1", now = NOW, extra: object = {}) =>
  createOrder(testDb, { ...customer, items, ...extra }, { ip, now });

describe("createOrder", () => {
  beforeAll(async () => {
    await resetTestDb();
    await resetDemo(testDb, NOW);
    for (const p of await testDb.product.findMany()) ids[p.slug] = p.id;
  });

  beforeEach(async () => {
    await testDb.rateLimitHit.deleteMany();
    await testDb.order.deleteMany({ where: { source: "store" } });
  });

  it("creates an order priced from the database", async () => {
    const res = await order([line("gayo", 250, 2)]);
    expect(res).toMatchObject({ ok: true });
    if (!res.ok) throw new Error("expected ok");
    expect(res.token.length).toBeGreaterThanOrEqual(20);
    const stored = await testDb.order.findUniqueOrThrow({ where: { token: res.token }, include: { items: true } });
    expect(stored).toMatchObject({
      source: "store",
      status: "new",
      subtotalCents: 3800,
      shippingCents: 0,
      totalCents: 3800,
      name: "Rina Hartono",
      email: "rina@example.com",
    });
    expect(stored.totalCents).toBe(stored.subtotalCents + stored.shippingCents);
    expect(stored.items).toHaveLength(1);
    expect(stored.items[0]).toMatchObject({ size: 250, qty: 2, unitCents: 1900 });
  });

  it("numbers the first new order 1063 after a reset", async () => {
    await resetDemo(testDb, NOW);
    for (const p of await testDb.product.findMany()) ids[p.slug] = p.id;
    const res = await order([line("gayo", 250, 1)], "11.11.11.11");
    expect(res).toMatchObject({ ok: true, number: 1063 });
  });

  it("charges shipping under two bags and keeps cents exact", async () => {
    const res = await order([line("kintamani", 1000, 1)]);
    if (!res.ok) throw new Error("expected ok");
    const stored = await testDb.order.findUniqueOrThrow({ where: { token: res.token } });
    expect(stored).toMatchObject({ subtotalCents: 7200, shippingCents: 400, totalCents: 7600 });
  });

  it("ignores client supplied prices and unknown fields", async () => {
    const res = await order(
      [{ ...line("gayo", 250, 1), unitCents: 1, price: 1 }],
      "2.2.2.2",
      NOW,
      { totalCents: 1, status: "shipped", source: "seed" },
    );
    if (!res.ok) throw new Error("expected ok");
    const stored = await testDb.order.findUniqueOrThrow({ where: { token: res.token }, include: { items: true } });
    expect(stored.items[0].unitCents).toBe(1900);
    expect(stored).toMatchObject({ totalCents: 2300, status: "new", source: "store" });
  });

  it("merges duplicate lines and rejects more than 10 of one size", async () => {
    const ok = await order([line("gayo", 250, 3), line("gayo", 250, 4)], "3.3.3.3");
    if (!ok.ok) throw new Error("expected ok");
    const stored = await testDb.order.findUniqueOrThrow({ where: { token: ok.token }, include: { items: true } });
    expect(stored.items).toHaveLength(1);
    expect(stored.items[0].qty).toBe(7);

    const bad = await order([line("gayo", 250, 6), line("gayo", 250, 6)], "3.3.3.3");
    expect(bad).toEqual({ ok: false, error: "invalid", message: "You can order up to 10 bags of each size." });
  });

  it("rejects invalid input without using a rate limit slot", async () => {
    const res = await order([], "4.4.4.4");
    expect(res).toMatchObject({ ok: false, error: "invalid" });
    expect(await testDb.rateLimitHit.count()).toBe(0);
  });

  it("rejects hidden products and writes nothing", async () => {
    const before = await testDb.order.count();
    const res = await order([line("flores-bajawa", 250, 1)], "5.5.5.5");
    expect(res).toEqual({
      ok: false,
      error: "unavailable",
      message: "Flores Bajawa is no longer available. Remove it from your bag to continue.",
    });
    expect(await testDb.order.count()).toBe(before);
    expect(await testDb.rateLimitHit.count()).toBe(0);
  });

  it("names unknown products generically", async () => {
    const res = await order([{ productId: "does-not-exist", size: 250, qty: 1 }], "5.5.5.6");
    expect(res).toMatchObject({
      ok: false,
      error: "unavailable",
      message: "This coffee is no longer available. Remove it from your bag to continue.",
    });
  });

  it("limits to 5 orders per IP per 10 minutes", async () => {
    for (let i = 0; i < 5; i++) {
      expect((await order([line("gayo", 250, 1)], "6.6.6.6")).ok).toBe(true);
    }
    const sixth = await order([line("gayo", 250, 1)], "6.6.6.6");
    expect(sixth).toMatchObject({ ok: false, error: "rate_limited" });
    expect((sixth as { retryAfterSec: number }).retryAfterSec).toBeGreaterThan(0);

    expect((await order([line("gayo", 250, 1)], "7.7.7.7")).ok).toBe(true);
    const later = new Date(NOW.getTime() + 10 * 60_000);
    expect((await order([line("gayo", 250, 1)], "6.6.6.6", later)).ok).toBe(true);
  });

  it("stores only a hashed rate limit key, never the raw IP", async () => {
    await order([line("gayo", 250, 1)], "203.0.113.77");
    const hits = await testDb.rateLimitHit.findMany();
    expect(hits).toHaveLength(1);
    expect(hits[0].key).toMatch(/^checkout:[0-9a-f]{32}$/);
    expect(JSON.stringify(hits)).not.toContain("203.0.113.77");
  });

  it("returns the same order for a repeated idempotency key without using a slot", async () => {
    const key = "0b7f3d1e-6a52-4c1f-9a39-8f6d2a1b7c01";
    const a = await order([line("gayo", 250, 1)], "12.12.12.12", NOW, { idempotencyKey: key });
    const b = await order([line("gayo", 250, 1)], "12.12.12.12", NOW, { idempotencyKey: key });
    if (!a.ok || !b.ok) throw new Error("expected ok");
    expect(b.token).toBe(a.token);
    expect(b.number).toBe(a.number);
    expect(await testDb.order.count({ where: { idempotencyKey: key } })).toBe(1);
    expect(await testDb.rateLimitHit.count()).toBe(1);
  });

  it("creates one order for concurrent requests with the same key", async () => {
    const key = "5c1d9e22-3b44-4f0a-8d77-2e9a6b1c3d02";
    const results = await Promise.all(
      Array.from({ length: 4 }, () => order([line("gayo", 250, 1)], "13.13.13.13", NOW, { idempotencyKey: key })),
    );
    const oks = results.filter((r) => r.ok) as { ok: true; token: string }[];
    expect(oks).toHaveLength(4);
    expect(new Set(oks.map((r) => r.token)).size).toBe(1);
    expect(await testDb.order.count({ where: { idempotencyKey: key } })).toBe(1);
  });

  it("rejects a stale expected total and writes nothing", async () => {
    const before = await testDb.order.count();
    const stale = await order([line("gayo", 250, 2)], "15.15.15.15", NOW, { expectedTotalCents: 3700 });
    expect(stale).toEqual({
      ok: false,
      error: "price_changed",
      message: "Prices changed since you opened checkout. Please review your order.",
    });
    expect(await testDb.order.count()).toBe(before);
    expect(await testDb.rateLimitHit.count()).toBe(0);

    const fresh = await order([line("gayo", 250, 2)], "15.15.15.15", NOW, { expectedTotalCents: 3800 });
    expect(fresh.ok).toBe(true);
  });

  it("rejects a malformed idempotency key", async () => {
    const res = await order([line("gayo", 250, 1)], "14.14.14.14", NOW, { idempotencyKey: "not-a-uuid" });
    expect(res).toMatchObject({ ok: false, error: "invalid" });
  });

  it("gives distinct numbers to concurrent orders", async () => {
    const [a, b] = await Promise.all([order([line("gayo", 250, 1)], "8.8.8.8"), order([line("toraja", 250, 2)], "8.8.8.8")]);
    if (!a.ok || !b.ok) throw new Error("expected both ok");
    expect(a.number).not.toBe(b.number);
  });

  it("never allows more than the limit under concurrency", async () => {
    const results = await Promise.all(Array.from({ length: 8 }, () => order([line("gayo", 250, 1)], "9.9.9.9")));
    expect(results.filter((r) => r.ok)).toHaveLength(5);
  });
});

describe("hitRateLimit", () => {
  beforeEach(async () => {
    await testDb.rateLimitHit.deleteMany();
  });

  it("computes retryAfterSec from the oldest hit and prunes old hits", async () => {
    const t0 = new Date("2026-12-01T03:00:00Z");
    for (let i = 0; i < 2; i++) await hitRateLimit(testDb, "k", 2, 60_000, new Date(t0.getTime() + i * 10_000));
    const blocked = await hitRateLimit(testDb, "k", 2, 60_000, new Date(t0.getTime() + 20_000));
    expect(blocked).toEqual({ ok: false, retryAfterSec: 40 });
    expect(await testDb.rateLimitHit.count({ where: { key: "k" } })).toBe(2);

    const after = await hitRateLimit(testDb, "k", 2, 60_000, new Date(t0.getTime() + 61_000));
    expect(after.ok).toBe(true);
    expect(await testDb.rateLimitHit.count({ where: { key: "k" } })).toBe(2);
  });
});
