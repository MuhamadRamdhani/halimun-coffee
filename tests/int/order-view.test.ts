import { beforeAll, describe, expect, it } from "vitest";
import { createOrder } from "@/server/services/orders";
import { resetDemo } from "@/server/services/demo";
import { getOrderByToken } from "@/server/services/order-view";
import { resetTestDb, testDb } from "./helpers";

const NOW = new Date("2026-12-01T03:00:00Z");

describe("getOrderByToken", () => {
  let productId = "";

  beforeAll(async () => {
    await resetTestDb();
    await resetDemo(testDb, NOW);
    productId = (await testDb.product.findFirstOrThrow({ where: { slug: "gayo" } })).id;
  });

  it("returns the order with items and totals, without private contact data", async () => {
    const res = await createOrder(
      testDb,
      {
        name: "Alex Example",
        email: "alex@example.com",
        address: "Jl. Contoh 1",
        city: "Bandung",
        postalCode: "40111",
        items: [{ productId, size: 250, qty: 2 }],
      },
      { ip: "10.0.0.1", now: NOW },
    );
    if (!res.ok) throw new Error("expected ok");
    const view = await getOrderByToken(testDb, res.token);
    expect(view).toMatchObject({
      number: res.number,
      status: "new",
      subtotalCents: 3800,
      shippingCents: 0,
      totalCents: 3800,
    });
    expect(view!.items).toEqual([{ name: "Gayo", size: 250, qty: 2, unitCents: 1900 }]);
    expect(JSON.stringify(view)).not.toContain("alex@example.com");
    expect(JSON.stringify(view)).not.toContain("Jl. Contoh");
  });

  it("returns null for unknown or malformed tokens", async () => {
    expect(await getOrderByToken(testDb, "does-not-exist")).toBeNull();
    expect(await getOrderByToken(testDb, "")).toBeNull();
    expect(await getOrderByToken(testDb, "x".repeat(500))).toBeNull();
  });

  it("returns null after the demo is reset", async () => {
    const res = await createOrder(
      testDb,
      {
        name: "Alex Example",
        email: "alex@example.com",
        address: "Jl. Contoh 1",
        city: "Bandung",
        postalCode: "40111",
        items: [{ productId, size: 250, qty: 1 }],
      },
      { ip: "10.0.0.2", now: NOW },
    );
    if (!res.ok) throw new Error("expected ok");
    await resetDemo(testDb, NOW);
    expect(await getOrderByToken(testDb, res.token)).toBeNull();
  });
});
