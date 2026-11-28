import { BatchForm } from "@/components/admin/BatchForm";
import { BatchLog } from "@/components/admin/BatchLog";
import { Topbar } from "@/components/admin/Topbar";
import { currentRoastDate, formatShortDate, roastDayNumber } from "@/lib/time";
import { db } from "@/server/db";
import { countBatchDays, listBatchDays, nextOriginId } from "@/server/services/batches";
import { requireSession } from "@/server/session";

export const dynamic = "force-dynamic";

const RECENT_DAYS = 3;

export default async function AdminBatchesPage({ searchParams }: { searchParams: Promise<{ all?: string | string[] }> }) {
  await requireSession();
  const { all } = await searchParams;
  const showAll = (Array.isArray(all) ? all[0] : all) === "1";
  const now = new Date();
  const roastDate = currentRoastDate(now);

  const [products, days, dayCount, defaultId] = await Promise.all([
    db.product.findMany({ where: { active: true }, orderBy: { sortOrder: "asc" }, select: { id: true, name: true } }),
    listBatchDays(db, { limit: showAll ? undefined : RECENT_DAYS }),
    countBatchDays(db),
    nextOriginId(db, now),
  ]);

  return (
    <>
      <Topbar title="Roast batches" now={now} />
      <div className="grid items-start gap-4 grid-cols-[minmax(0,360px)_minmax(0,1fr)] max-[1100px]:grid-cols-[minmax(0,1fr)]">
        {products.length > 0 ? (
          <BatchForm
            products={products}
            defaultProductId={defaultId ?? products[0].id}
            dayLabel={`Roast day ${roastDayNumber(roastDate)} · ${formatShortDate(roastDate)}`}
          />
        ) : (
          <p className="rounded-[6px] border border-line bg-panel p-[18px] text-ink-2">No beans are on sale, so there is nothing to roast.</p>
        )}
        <BatchLog days={days} hasOlder={dayCount > RECENT_DAYS} showingAll={showAll} />
      </div>
    </>
  );
}
