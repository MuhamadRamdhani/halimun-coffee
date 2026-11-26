import { formatLongDate } from "@/lib/time";
import type { StoreProduct } from "@/server/services/store";
import { BeanGrid } from "./BeanGrid";

const WORDS = ["Zero", "One", "Two", "Three", "Four"];

type BeansSectionProps = { products: StoreProduct[]; roastDate: string; roastDayNumber: number };

export function BeansSection({ products, roastDate, roastDayNumber }: BeansSectionProps) {
  const n = products.length;
  const count = WORDS[n] ?? String(n);
  // Long date without the year, like "Monday 7 December"
  const day = formatLongDate(roastDate).replace(/ \d{4}$/, "");
  return (
    <section id="beans" aria-labelledby="beans-title" className="[padding-block:clamp(72px,9vw,140px)]">
      <div className="wrap">
        <div className="mb-[clamp(32px,4vw,56px)] grid items-end gap-x-12 gap-y-6 min-[821px]:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
          <div className="grid gap-3.5">
            <p className="font-mono text-[0.75rem] uppercase tracking-[0.1em] text-ink-2">
              This week&apos;s roast · Roast day No. {roastDayNumber}
            </p>
            <h2
              id="beans-title"
              className="font-display text-[clamp(2rem,4.6vw,3.9rem)] font-[750] leading-[0.98] tracking-[-0.03em] text-balance [font-variation-settings:'wdth'_112]"
            >
              {count} {n === 1 ? "origin" : "origins"}, roasted {day}.
            </h2>
          </div>
          <p className="max-w-[26rem] text-ink-2">
            Ships Tuesday from Bandung in a valve bag. Free shipping when you order two bags or more.
          </p>
        </div>
        <BeanGrid products={products} />
      </div>
    </section>
  );
}
