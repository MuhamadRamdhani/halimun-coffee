"use client";

import { useRef, useState } from "react";
import type { StoreProduct } from "@/server/services/store";
import { CartDrawer } from "./CartDrawer";
import { useCart } from "./CartProvider";
import { Header } from "./Header";

export function StoreHeader({ products }: { products: StoreProduct[] }) {
  const { count } = useCart();
  const [open, setOpen] = useState(false);
  const bagRef = useRef<HTMLButtonElement>(null);
  return (
    <>
      <Header bagCount={count} onOpenBag={() => setOpen(true)} bagRef={bagRef} />
      <CartDrawer open={open} onClose={() => setOpen(false)} products={products} returnFocusRef={bagRef} />
    </>
  );
}
