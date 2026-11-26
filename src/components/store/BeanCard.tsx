"use client";

import { useState, type ReactNode } from "react";
import { Button } from "@/components/ui/Button";
import { formatMoney } from "@/lib/money";
import type { BagSize } from "@/lib/pricing";
import type { StoreProduct } from "@/server/services/store";
import { Contour } from "./Contour";

type BeanCardProps = {
  product: StoreProduct;
  onAdd: (productId: string, size: BagSize) => void;
  seed?: number;
};

const SIZES: { size: BagSize; label: string }[] = [
  { size: 250, label: "250 g" },
  { size: 1000, label: "1 kg" },
];

export function BeanCard({ product: p, onAdd, seed = 3 }: BeanCardProps) {
  const [size, setSize] = useState<BagSize>(250);
  const cents = size === 250 ? p.price250Cents : p.price1000Cents;
  const unit = SIZES.find((s) => s.size === size)!.label;

  return (
    <article
      data-card
      className="grid grid-rows-[auto_1fr] overflow-hidden rounded-[4px] border border-line-strong bg-bg min-[640px]:max-[999px]:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] min-[640px]:max-[999px]:grid-rows-none"
    >
      <div className="relative grid min-h-[190px] content-between overflow-hidden bg-surface p-[18px]">
        <Contour seed={seed} altitudeM={p.altitudeM} />
        <div className="relative flex justify-between gap-3 font-mono text-[0.75rem] uppercase tracking-[0.06em] text-ink-2">
          <span>{p.region}</span>
          <span>{p.coord}</span>
        </div>
        <div className="relative">
          <p className="mb-1.5 font-mono text-[0.75rem] uppercase tracking-[0.06em] text-ink-2">
            ▲ {p.altitudeM.toLocaleString("en-US")} m
          </p>
          <h3 className="font-display text-[clamp(2.2rem,3.4vw,3rem)] font-extrabold leading-[0.9] tracking-[-0.035em] [font-variation-settings:'wdth'_115]">
            {p.name}
          </h3>
        </div>
      </div>
      <div className="grid content-start gap-[18px] px-[18px] pb-[18px] pt-5">
        <p className="text-[1.2rem] italic leading-[1.35]">{p.notes}</p>
        <dl className="grid border-t border-line">
          <SpecRow label="Process">{p.process}</SpecRow>
          <SpecRow label="Varietal">{p.varietal}</SpecRow>
          <SpecRow label="Roast">
            <span data-meter aria-hidden="true" className="mr-2 inline-flex gap-[3px] align-middle">
              {[1, 2, 3, 4, 5].map((n) => (
                <i
                  key={n}
                  data-on={n <= p.roastLevel ? "true" : "false"}
                  className="h-1.5 w-3.5 rounded-[1px] bg-line-strong data-[on=true]:bg-bean-roast"
                />
              ))}
            </span>
            {p.roastLabel}
          </SpecRow>
        </dl>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <fieldset className="m-0 inline-flex rounded-[3px] border border-line-strong p-0.5">
            <legend className="sr-only">Bag size for {p.name}</legend>
            {SIZES.map((s) => (
              <span key={s.size} className="inline-flex">
                <input
                  type="radio"
                  name={`w-${p.slug}`}
                  id={`w-${p.slug}-${s.size}`}
                  value={s.size}
                  checked={size === s.size}
                  onChange={() => setSize(s.size)}
                  className="peer pointer-events-none absolute opacity-0"
                />
                <label
                  htmlFor={`w-${p.slug}-${s.size}`}
                  className="cursor-pointer rounded-[2px] px-2.5 py-1.5 font-mono text-[0.75rem] text-ink-2 transition-colors duration-200 peer-checked:bg-ink peer-checked:text-bg peer-focus-visible:outline-2 peer-focus-visible:outline-offset-1 peer-focus-visible:outline-cherry motion-reduce:transition-none"
                >
                  {s.label}
                </label>
              </span>
            ))}
          </fieldset>
          <p className="font-display text-[1.5rem] font-bold tracking-[-0.02em] tabular-nums">
            <span>{formatMoney(cents)}</span>{" "}
            <small className="font-mono text-[0.7rem] font-normal tracking-[0.04em] text-ink-3">/ {unit}</small>
          </p>
        </div>
        <Button size="lg" className="justify-center" onClick={() => onAdd(p.id, size)}>
          Add to bag
        </Button>
      </div>
    </article>
  );
}

function SpecRow({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex justify-between gap-3 border-b border-line py-2">
      <dt className="pt-[3px] font-mono text-[0.7rem] uppercase tracking-[0.08em] text-ink-3">{label}</dt>
      <dd className="text-right text-[1rem]">{children}</dd>
    </div>
  );
}
