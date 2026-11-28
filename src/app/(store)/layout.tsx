import type { ReactNode } from "react";
import { CartProvider } from "@/components/store/CartProvider";
import { StoreHeader } from "@/components/store/StoreHeader";
import { ToastProvider } from "@/components/ui/Toast";
import { db } from "@/server/db";
import { getActiveProducts } from "@/server/services/store";

export default async function StoreLayout({ children }: { children: ReactNode }) {
  // Products price the bag lines in the drawer
  const products = await getActiveProducts(db);
  return (
    <ToastProvider>
      <CartProvider>
        <StoreHeader products={products} />
        <main>{children}</main>
      </CartProvider>
    </ToastProvider>
  );
}
