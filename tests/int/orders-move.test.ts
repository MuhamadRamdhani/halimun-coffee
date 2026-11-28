import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { createOrder, getAdminOrder, listOrders, moveOrder, orderStatusCounts } from "@/server/services/orders";
import { resetDemo } from "@/server/services/demo";
import { resetTestDb, testDb } from "./helpers";

const NOW = new Date("2026-12-01T03:00:00Z");
const STALE = "This order changed in another tab. Refresh to see its current status.";
const GONE = "This order no longer exists. Demo data may have been reset.";

describe("moveOrder", () => {
  beforeEach(async () => {
    await resetTestDb();
    await resetDemo(testDb, NOW);
  });

  it("moves one step forward and back", async () => {
    expect(await moveOrder(testDb, 1062, "new", "roasting")).toEqual({ ok: true, status: "roasting" });
    expect((await testDb.order.findFirstOrThrow({ where: { number: 1062 } })).status).toBe("roasting");
    expect(await moveOrder(testDb, 1062, "roasting", "new")).toEqual({ ok: true, status: "new" });
  });

  it("rejects a jump of more than one step and a no-op", async () => {
    expect(await moveOrder(testDb, 1062, "new", "packed")).toMatchObject({ ok: false });
    expect(await moveOrder(testDb, 1062, "new", "new")).toMatchObject({ ok: false });
    expect((await testDb.order.findFirstOrThrow({ where: { number: 1062 } })).status).toBe("new");
  });

  it("rejects a stale from status without changing the order", async () => {
    await moveOrder(testDb, 1062, "new", "roasting");
    expect(await moveOrder(testDb, 1062, "new", "roasting")).toEqual({ ok: false, message: STALE });
    expect((await testDb.order.findFirstOrThrow({ where: { number: 1062 } })).status).toBe("roasting");
  });

  it("reports a missing order", async () => {
    expect(await moveOrder(testDb, 999999, "new", "roasting")).toEqual({ ok: false, message: GONE });
  });

  it("lets only one of two concurrent moves win", async () => {
    const results = await Promise.all([
      moveOrder(testDb, 1061, "new", "roasting"),
      moveOrder(testDb, 1061, "new", "roasting"),
    ]);
    expect(results.filter((r) => r.ok)).toHaveLength(1);
  });
});

describe("listOrders", () => {
  beforeAll(async () => {
    await resetTestDb();
    await resetDemo(testDb, NOW);
  });

  it("returns every order newest first and counts by status", async () => {
    const all = await listOrders(testDb, {});
    expect(all).toHaveLength(15);
    expect(all[0].number).toBe(1062);
    expect(await orderStatusCounts(testDb)).toEqual({ new: 9, roasting: 2, packed: 1, shipped: 3 });
  });

  it("filters by status", async () => {
    const rows = await listOrders(testDb, { status: "roasting" });
    expect(rows).toHaveLength(2);
    expect(rows.every((r) => r.status === "roasting")).toBe(true);
  });

  it("searches order number, name and city case-insensitively", async () => {
    expect((await listOrders(testDb, { q: "HLM-1059" })).map((r) => r.number)).toEqual([1059]);
    expect((await listOrders(testDb, { q: "1059" })).map((r) => r.number)).toEqual([1059]);
    expect((await listOrders(testDb, { q: "hlm-1059" })).map((r) => r.number)).toEqual([1059]);
    expect((await listOrders(testDb, { q: "kevin" })).map((r) => r.number)).toContain(1059);
    expect(await listOrders(testDb, { q: "bandung" })).toHaveLength(4);
    expect(await listOrders(testDb, { q: "zzz-nothing" })).toEqual([]);
  });

  it("keeps seed orders unmasked and carries item snapshots", async () => {
    const [row] = await listOrders(testDb, { q: "1062" });
    expect(row.source).toBe("seed");
    expect(row.email).not.toContain("***");
    expect(row.address).not.toMatch(/hidden/);
    expect(row.items[0]).toMatchObject({ name: expect.any(String), size: expect.any(Number), unitCents: expect.any(Number) });
    expect(row.totalCents).toBe(row.subtotalCents + row.shippingCents);
  });

  it("masks email and address for store orders in every read path", async () => {
    const products = await testDb.product.findMany();
    const res = await createOrder(
      testDb,
      {
        name: "Rina Hartono",
        email: "ayu@example.com",
        address: "Jl. Dago 112",
        city: "Bandung",
        postalCode: "40135",
        items: [{ productId: products[0].id, size: 250, qty: 1 }],
      },
      { ip: "3.3.3.3", now: NOW },
    );
    if (!res.ok) throw new Error("expected ok");
    const listed = (await listOrders(testDb, { q: String(res.number) }))[0];
    expect(listed).toMatchObject({ source: "store", email: "a***@example.com", address: "Address hidden · Bandung" });
    const one = await getAdminOrder(testDb, res.number);
    expect(one).toMatchObject({ email: "a***@example.com", address: "Address hidden · Bandung" });
    expect(JSON.stringify([listed, one])).not.toContain("Jl. Dago 112");
    expect(JSON.stringify([listed, one])).not.toContain("ayu@");
  });

  it("returns null for an unknown order number", async () => {
    expect(await getAdminOrder(testDb, 424242)).toBeNull();
  });
});
