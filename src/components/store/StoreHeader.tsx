"use client";

import { Header } from "./Header";

// Bag wiring arrives with the cart; for now the button does nothing
export function StoreHeader() {
  return <Header bagCount={0} onOpenBag={() => {}} />;
}
