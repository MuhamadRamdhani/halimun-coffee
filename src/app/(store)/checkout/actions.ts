"use server";

import { headers } from "next/headers";
import { clientIp } from "@/lib/client-ip";
import type { PlaceOrderState } from "@/lib/checkout";
import { db } from "@/server/db";
import { createOrder } from "@/server/services/orders";

const GENERIC = "Something went wrong. Please try again.";

const text = (fd: FormData, key: string) => {
  const v = fd.get(key);
  return typeof v === "string" ? v : "";
};

// A missing or non-numeric value is left out so the server skips the price check
function expectedTotal(fd: FormData): number | undefined {
  const raw = text(fd, "expectedTotalCents");
  return /^[0-9]+$/.test(raw) ? Number(raw) : undefined;
}

export async function placeOrder(_prev: PlaceOrderState, formData: FormData): Promise<PlaceOrderState> {
  try {
    const result = await createOrder(
      db,
      {
        name: text(formData, "name"),
        email: text(formData, "email"),
        address: text(formData, "address"),
        city: text(formData, "city"),
        postalCode: text(formData, "postalCode"),
        notes: text(formData, "notes"),
        idempotencyKey: text(formData, "idempotencyKey"),
        expectedTotalCents: expectedTotal(formData),
        items: JSON.parse(text(formData, "lines") || "[]"),
      },
      { ip: clientIp(await headers()), now: new Date() },
    );
    if (result.ok) return { token: result.token };
    if (result.error === "invalid") return { error: result.message, fieldErrors: result.fields };
    if (result.error === "price_changed") return { error: result.message, priceChanged: true };
    return { error: result.message };
  } catch {
    // Fixed message only, so input values and error details never reach logs or the client
    console.error("placeOrder failed");
    return { error: GENERIC };
  }
}
