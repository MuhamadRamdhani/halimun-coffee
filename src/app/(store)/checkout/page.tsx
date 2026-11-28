import type { Metadata } from "next";
import { CheckoutForm } from "@/components/store/CheckoutForm";
import { db } from "@/server/db";
import { getActiveProducts } from "@/server/services/store";
import { placeOrder } from "./actions";

// Prices must be current, so never serve a prerendered summary
export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Checkout · Halimun Coffee Roasters" };

export default async function CheckoutPage() {
  // Products only price the summary; the server prices the real order
  const products = await getActiveProducts(db);
  return (
    <section className="wrap [padding-block:clamp(40px,6vw,88px)]">
      <h1 className="mb-8 font-display text-[clamp(2rem,4.6vw,3.9rem)] font-[750] leading-[0.98] tracking-[-0.03em] [font-variation-settings:'wdth'_112]">
        Checkout
      </h1>
      <CheckoutForm products={products} action={placeOrder} />
    </section>
  );
}
