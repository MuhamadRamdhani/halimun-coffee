import Link from "next/link";
import { buttonClass } from "@/components/ui/Button";
import { formatLongDate, isMondayWib, roastDayNumber, wibDate } from "@/lib/time";

export function Topbar({ title, now }: { title: string; now: Date }) {
  const today = wibDate(now);
  const label = isMondayWib(now) ? `${formatLongDate(today)} · Roast day ${roastDayNumber(today)}` : formatLongDate(today);

  return (
    <header className="flex flex-wrap items-end justify-between gap-x-6 gap-y-3 border-b border-line pb-[18px]">
      <div>
        <p className="font-mono text-[0.7rem] uppercase tracking-[0.08em] text-ink-3">{label}</p>
        <h1 className="mt-1.5 font-display text-[clamp(1.7rem,3vw,2.3rem)] font-extrabold leading-none tracking-[-0.03em] [font-variation-settings:'wdth'_112]">
          {title}
        </h1>
      </div>
      <div className="flex flex-wrap items-center gap-2.5">
        <span className="rounded-[3px] border border-dashed border-line-strong px-2 py-[5px] font-mono text-[0.68rem] uppercase tracking-[0.06em] text-ink-2">
          Concept project · demo data
        </span>
        <Link href="/" className={buttonClass("ghost")}>View store ↗</Link>
      </div>
    </header>
  );
}
