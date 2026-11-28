import Link from "next/link";
import { buttonClass } from "@/components/ui/Button";
import { dtrPct, formatMmss, isTypicalLoss, weightLossPct } from "@/lib/roast";
import { formatShortDate } from "@/lib/time";
import type { BatchDay } from "@/server/services/batches";

const th = "whitespace-nowrap border-b border-line-strong pb-2 pr-3 text-right font-mono text-[0.66rem] font-medium uppercase tracking-[0.08em] text-ink-3";
const td = "whitespace-nowrap border-b border-line py-[11px] pr-3 text-right align-middle font-mono tabular-nums";

export function BatchLog({ days, hasOlder, showingAll }: { days: BatchDay[]; hasOlder: boolean; showingAll: boolean }) {
  return (
    <div className="grid min-w-0 content-start gap-3.5 rounded-[6px] border border-line bg-panel p-[18px]">
      <div className="flex flex-wrap items-baseline justify-between gap-3">
        <h2 className="text-base font-bold tracking-[-0.01em]">Batch log</h2>
        <p className="text-[0.82rem] text-ink-3">Typical: 14–18% weight loss, 18–25% development</p>
      </div>
      <div className="-mx-[18px] overflow-x-auto px-[18px]">
        <table className="w-full border-collapse text-[0.9rem]">
          <thead>
            <tr>
              <th className={`${th} text-left`}>Origin</th>
              <th className={th}>Green</th>
              <th className={th}>Roasted</th>
              <th className={th}>Loss</th>
              <th className={th}>1st crack</th>
              <th className={th}>Drop</th>
              <th className={th}>Dev</th>
              <th className={th}>Temp</th>
              <th className={th}>Agtron</th>
              <th className={`${th} text-left`}>Notes</th>
            </tr>
          </thead>
          {days.map((d) => (
            <tbody key={d.date}>
              <tr>
                <td colSpan={10} className="bg-surface/60 py-[7px] pl-2 font-mono text-[0.72rem] uppercase tracking-[0.06em] text-ink-2">
                  Roast day {d.number} · {formatShortDate(d.date)} · {d.totalRoastedKg.toFixed(1)} kg out
                </td>
              </tr>
              {d.batches.map((b) => {
                const loss = weightLossPct(b.greenKg, b.roastedKg);
                return (
                  <tr key={b.id}>
                    <td className={`${td} text-left font-display`}>{b.name}</td>
                    <td className={td}>{b.greenKg.toFixed(1)}</td>
                    <td className={td}>{b.roastedKg.toFixed(1)}</td>
                    <td className={`${td} ${isTypicalLoss(loss) ? "" : "text-warn"}`}>{loss.toFixed(1)}%</td>
                    <td className={td}>{formatMmss(b.firstCrackSec)}</td>
                    <td className={td}>{formatMmss(b.dropSec)}</td>
                    <td className={td}>{dtrPct(b.firstCrackSec, b.dropSec).toFixed(0)}%</td>
                    <td className={td}>{b.dropTempC}°</td>
                    <td className={td}>{b.agtron}</td>
                    <td className="min-w-40 whitespace-normal border-b border-line py-[11px] pr-3 text-left align-middle font-display text-[0.85rem] text-ink-2">
                      {b.notes || "–"}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          ))}
        </table>
      </div>
      {days.length === 0 && <p className="py-7 text-center text-ink-3">No batches logged yet.</p>}
      {hasOlder && !showingAll && (
        <Link href="/admin/batches?all=1" scroll={false} className={buttonClass("ghost", { className: "justify-self-start" })}>
          Show older
        </Link>
      )}
    </div>
  );
}
