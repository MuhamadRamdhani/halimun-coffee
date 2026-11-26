import type { ReactNode } from "react";
import { StoreHeader } from "@/components/store/StoreHeader";
import { ToastProvider } from "@/components/ui/Toast";

export default function StoreLayout({ children }: { children: ReactNode }) {
  return (
    <ToastProvider>
      <StoreHeader />
      <main>{children}</main>
    </ToastProvider>
  );
}
