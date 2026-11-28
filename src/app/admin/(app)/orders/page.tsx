import { OrdersView } from "@/components/admin/OrdersView";
import { Topbar } from "@/components/admin/Topbar";
import { ORDER_STATUSES } from "@/lib/status";
import { db } from "@/server/db";
import { getAdminOrder, listOrders, orderStatusCounts } from "@/server/services/orders";
import { requireSession } from "@/server/session";

export const dynamic = "force-dynamic";

type Params = { status?: string | string[]; q?: string | string[]; open?: string | string[] };

const first = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);

export default async function AdminOrdersPage({ searchParams }: { searchParams: Promise<Params> }) {
  await requireSession();
  const params = await searchParams;

  const rawStatus = first(params.status);
  const status = ORDER_STATUSES.find((s) => s === rawStatus);
  const q = (first(params.q) ?? "").trim().slice(0, 80);
  const openMatch = /^HLM-(\d{1,9})$/.exec(first(params.open) ?? "");
  const openNumber = openMatch ? Number(openMatch[1]) : null;

  const [rows, counts, openOrder] = await Promise.all([
    listOrders(db, { status, q }),
    orderStatusCounts(db),
    openNumber === null ? null : getAdminOrder(db, openNumber),
  ]);

  return (
    <>
      <Topbar title="Orders" now={new Date()} />
      <OrdersView rows={rows} counts={counts} status={status ?? null} q={q} openNumber={openNumber} openOrder={openOrder} />
    </>
  );
}
