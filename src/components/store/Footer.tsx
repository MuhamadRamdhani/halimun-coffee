import { formatLongDate } from "@/lib/time";
import { Newsletter } from "./Newsletter";

type FooterProps = { roastDate: string; roastDayNumber: number };

export function Footer({ roastDate, roastDayNumber }: FooterProps) {
  // "Monday 7 December 2026" becomes "Dec 2026"
  const [month, year] = formatLongDate(roastDate).split(" ").slice(2);
  return (
    <footer className="overflow-hidden bg-deep text-on-deep">
      <div className="wrap grid gap-[clamp(40px,6vw,72px)] [padding-block:clamp(56px,7vw,96px)_24px]">
        <div className="grid items-end gap-x-12 gap-y-6 min-[821px]:grid-cols-2">
          <h2 className="font-display text-[clamp(1.8rem,3.6vw,3rem)] font-[750] leading-[0.98] tracking-[-0.03em] text-balance [font-variation-settings:'wdth'_112]">
            Hear about the next roast first.
          </h2>
          <Newsletter />
        </div>
        <div
          aria-hidden="true"
          className="select-none font-display text-[clamp(4rem,15.5vw,15rem)] font-extrabold leading-[0.8] tracking-[-0.05em] text-[color-mix(in_oklch,var(--on-deep),var(--deep)_82%)] [font-variation-settings:'wdth'_125]"
        >
          Halimun
        </div>
        <div className="flex flex-wrap justify-between gap-x-8 gap-y-3 border-t border-on-deep-line pt-[18px] text-[0.9rem] text-on-deep-2">
          <span>
            Halimun is a concept project made for a portfolio. It is not a real business, and the products and
            prices are fictional.
          </span>
          <span className="font-mono text-[0.75rem] uppercase tracking-[0.06em] tabular-nums">
            Roast day No. {roastDayNumber} · {month.slice(0, 3)} {year}
          </span>
        </div>
      </div>
    </footer>
  );
}
