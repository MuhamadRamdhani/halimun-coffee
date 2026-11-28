import { BeanEditor } from "@/components/admin/BeanEditor";
import { Topbar } from "@/components/admin/Topbar";
import { db } from "@/server/db";
import { listAdminProducts } from "@/server/services/products";
import { requireSession } from "@/server/session";

export const dynamic = "force-dynamic";

export default async function AdminBeansPage() {
  await requireSession();
  const products = await listAdminProducts(db);

  return (
    <>
      <Topbar title="Beans" now={new Date()} />
      <p className="max-w-[60ch] text-ink-2">
        The store reads prices, notes and availability from here. Save a change and it shows on the store page right away.
      </p>
      <BeanEditor products={products} />
    </>
  );
}
