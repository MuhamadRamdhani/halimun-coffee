import { Pill } from "@/components/ui/Pill";
import type { PlanRow } from "@/lib/roast";

const kg = (n: number) => `${n.toFixed(1)} kg`;

// Origin swatches keyed by the first word of the product name
const DOT: Record<string, string> = {
  gayo: "oklch(0.62 0.12 140)",
  kintamani: "oklch(0.66 0.15 55)",
  toraja: "oklch(0.45 0.08 40)",
  flores: "oklch(0.55 0.1 300)",
};

const th =
  "whitespace-nowrap border-b border-line-strong pb-2 pr-3 text-left font-mono text-[0.66rem] font-medium uppercase tracking-[0.08em] text-ink-3";
const td = "whitespace-nowrap border-b border-line py-[11px] pr-3 align-middle group-last:border-b-0";

export function RoastPlanTable({ plan }: { plan: PlanRow[] }) {
  return (
    <div className="grid min-w-0 content-start gap-3.5 rounded-[6px] border border-line bg-panel p-[18px]">
      <div className="flex flex-wrap items-baseline justify-between gap-3">
        <h2 className="text-base font-bold tracking-[-0.01em]">Roast plan</h2>
        <p className="text-[0.82rem] text-ink-3">Green needed assumes 16% weight loss</p>
      </div>
      <div className="-mx-[18px] overflow-x-auto px-[18px]">
        <table className="w-full border-collapse text-[0.9rem]">
          <thead>
            <tr>
              <th className={th}>Origin</th>
              <th className={`${th} text-right`}>Orders</th>
              <th className={`${th} text-right`}>Café shelf</th>
              <th className={`${th} text-right`}>Roast target</th>
              <th className={`${th} text-right`}>Green needed</th>
              <th className={th}>Green in stock</th>
              <th className={th}>Today</th>
            </tr>
          </thead>
          <tbody>
            {plan.map((p) => {
              const fill = Math.min(100, (p.greenStockKg / Math.max(p.greenNeededKg * 2, 0.1)) * 100);
              return (
                <tr key={p.productId} className="group">
                  <td className={td}>
                    <span
                      aria-hidden
                      className="mr-2 inline-block size-2 rounded-[2px] align-[1px]"
                      style={{ background: DOT[p.name.split(" ")[0].toLowerCase()] ?? "var(--ink-3)" }}
                    />
                    {p.name}
                  </td>
                  <td className={`${td} text-right tabular-nums`}>{kg(p.forOrdersKg)}</td>
                  <td className={`${td} text-right tabular-nums`}>{kg(p.shelfKg)}</td>
                  <td className={`${td} text-right tabular-nums`}><b>{kg(p.targetKg)}</b></td>
                  <td className={`${td} text-right tabular-nums`}>{kg(p.greenNeededKg)}</td>
                  <td className={td}>
                    <div className="grid min-w-[120px] gap-[5px]">
                      <span className="text-[0.85rem] tabular-nums">
                        {kg(p.greenStockKg)}
                        {p.short && (
                          <span className="ml-1.5">
                            <Pill tone="warn">Short {kg(p.shortByKg)}</Pill>
                          </span>
                        )}
                      </span>
                      <div className="relative h-1.5 w-full min-w-20 overflow-hidden rounded-[3px] bg-line">
                        <i
                          className={`absolute inset-y-0 left-0 rounded-[3px] ${p.short ? "bg-warn" : "bg-ok"}`}
                          style={{ width: `${fill.toFixed(0)}%` }}
                        />
                      </div>
                    </div>
                  </td>
                  <td className={td}>
                    {p.doneKg > 0 ? <Pill tone="ok">Done {kg(p.doneKg)}</Pill> : <Pill tone="new">To do</Pill>}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <p className="text-[0.8rem] text-ink-3">Bar shows stock against two batches&apos; worth of green coffee.</p>
    </div>
  );
}
