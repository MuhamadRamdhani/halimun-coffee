import type { Metadata } from "next";
import type { ReactNode } from "react";
import { Sidebar } from "@/components/admin/Sidebar";
import { ToastProvider } from "@/components/ui/Toast";
import { db } from "@/server/db";
import { requireSession } from "@/server/session";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Halimun admin", robots: { index: false } };

export default async function AdminLayout({ children }: { children: ReactNode }) {
  await requireSession();
  const newCount = await db.order.count({ where: { status: "new" } });

  return (
    <ToastProvider>
      <div className="grid min-h-svh grid-cols-[232px_minmax(0,1fr)] font-display text-[0.95rem] leading-normal max-[900px]:grid-cols-[minmax(0,1fr)] max-[900px]:content-start">
        <Sidebar newCount={newCount} />
        <main className="grid min-w-0 content-start gap-6 pb-14 pt-[22px] pl-[max(16px,clamp(16px,3vw,40px),env(safe-area-inset-left,0px))] pr-[max(16px,clamp(16px,3vw,40px),env(safe-area-inset-right,0px))]">
          {children}
        </main>
      </div>
    </ToastProvider>
  );
}
