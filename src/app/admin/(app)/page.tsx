import Link from "next/link";
import { Headline } from "@/components/admin/Headline";
import { KpiTiles } from "@/components/admin/KpiTiles";
import { LatestOrders } from "@/components/admin/LatestOrders";
import { Pipeline } from "@/components/admin/Pipeline";
import { RoastPlanTable } from "@/components/admin/RoastPlanTable";
import { Topbar } from "@/components/admin/Topbar";
import { WeekChart } from "@/components/admin/WeekChart";
import { buttonClass } from "@/components/ui/Button";
import { addDays, wibDate } from "@/lib/time";
import { db } from "@/server/db";
import { getOverview } from "@/server/services/overview";
import { requireSession } from "@/server/session";

export const dynamic = "force-dynamic";

const grid2 = "grid items-start gap-4 grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)] max-[1100px]:grid-cols-[minmax(0,1fr)]";

export default async function AdminOverviewPage() {
  await requireSession();
  const now = new Date();
  const o = await getOverview(db, now);

  return (
    <>
      <Topbar title="Overview" now={now} />
      <div className="flex flex-wrap items-end justify-between gap-4">
        <Headline o={o} />
        <Link href="/admin/batches" className={buttonClass("primary")}>Log a batch</Link>
      </div>
      <KpiTiles
        {...o}
        planSize={o.plan.length}
        sinceDate={addDays(o.roastDate, -6)}
        untilDate={o.isRoastDay ? o.roastDate : wibDate(now)}
      />
      <div className={grid2}>
        <RoastPlanTable plan={o.plan} />
        <Pipeline counts={o.statusCounts} />
      </div>
      <div className={grid2}>
        <div className="grid min-w-0 content-start gap-3.5 rounded-[6px] border border-line bg-panel p-[18px]">
          <div className="flex flex-wrap items-baseline justify-between gap-3">
            <h2 className="text-base font-bold tracking-[-0.01em]">Roasted per week</h2>
            <p className="text-[0.82rem] text-ink-3">Kilograms out of the drum, by roast day</p>
          </div>
          <WeekChart
            weeks={o.weeks}
            currentDate={o.roastDate}
            currentRoastedKg={o.currentRoastedKg}
            currentTargetKg={o.currentTargetKg}
            isRoastDay={o.isRoastDay}
          />
        </div>
        <LatestOrders orders={o.latest} />
      </div>
    </>
  );
}
