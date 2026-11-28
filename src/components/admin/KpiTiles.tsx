import { formatMoney } from "@/lib/money";
import { formatShortDate } from "@/lib/time";
import type { Overview } from "@/server/services/overview";

const kg = (n: number) => `${n.toFixed(1)} kg`;

type Props = Pick<
  Overview,
  "waitingCount" | "waitingValueCents" | "currentTargetKg" | "currentRoastedKg" | "batchesThisRoast" | "isRoastDay"
> & {
  planSize: number;
  sinceDate: string;
  untilDate: string;
};

export function KpiTiles(p: Props) {
  const when = p.isRoastDay ? "today" : "this week";
  const perOrder = p.waitingCount > 0 ? Math.round(p.waitingValueCents / p.waitingCount) : 0;
  const tiles = [
    {
      label: "Orders since last roast",
      value: String(p.waitingCount),
      note: `${formatShortDate(p.sinceDate)} – ${formatShortDate(p.untilDate)}`,
    },
    { label: "Order value", value: formatMoney(p.waitingValueCents), note: `${formatMoney(perOrder)} per order` },
    { label: `To roast ${when}`, value: kg(p.currentTargetKg), note: "Roasted weight, orders + café shelf" },
    { label: `Logged ${when}`, value: kg(p.currentRoastedKg), note: `${p.batchesThisRoast} of ${p.planSize} batches done` },
  ];
  return (
    <div className="grid grid-cols-4 gap-3 max-[1100px]:grid-cols-2">
      {tiles.map((t) => (
        <div key={t.label} className="grid min-w-0 gap-1 rounded-[6px] border border-line bg-panel px-4 py-3.5">
          <span className="font-mono text-[0.7rem] uppercase tracking-[0.08em] text-ink-3">{t.label}</span>
          <b className="font-display text-[1.9rem] font-bold leading-[1.1] tracking-[-0.03em] tabular-nums [font-variation-settings:'wdth'_110]">
            {t.value}
          </b>
          <small className="text-[0.8rem] text-ink-3">{t.note}</small>
        </div>
      ))}
    </div>
  );
}
