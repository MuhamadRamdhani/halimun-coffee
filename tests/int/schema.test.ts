import { beforeEach, describe, expect, it } from "vitest";
import { resetTestDb, testDb } from "./helpers";

describe("schema", () => {
  beforeEach(async () => {
    await resetTestDb();
  });

  it("creates an order with an item and numbers it from 1", async () => {
    const product = await testDb.product.create({
      data: {
        slug: "gayo",
        name: "Gayo",
        region: "Aceh",
        coord: "4.6N 96.8E",
        altitudeM: 1400,
        process: "Washed",
        varietal: "Ateng",
        roastLevel: 2,
        roastLabel: "Medium",
        notes: "Cacao, citrus",
        price250Cents: 1900,
        price1000Cents: 6500,
        active: true,
        greenStockKg: 18.5,
        shelfKg: 7,
        sortOrder: 1,
      },
    });
    const order = await testDb.order.create({
      data: {
        token: "tok-1",
        source: "store",
        status: "new",
        name: "Rina",
        email: "rina@example.com",
        address: "Jl. Braga 1",
        city: "Bandung",
        postalCode: "40111",
        subtotalCents: 1900,
        shippingCents: 400,
        totalCents: 2300,
        items: { create: [{ productId: product.id, size: 250, qty: 1, unitCents: 1900 }] },
      },
      include: { items: true },
    });
    expect(order.number).toBe(1);
    expect(order.items[0].unitCents).toBe(1900);
  });
});
