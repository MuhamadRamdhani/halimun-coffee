"use client";

import { useId, useState } from "react";
import { brewPlan } from "@/lib/brew";

type Ratio = 15 | 16 | 17;
const RATIOS: Ratio[] = [15, 16, 17];

const fieldLabel = "font-mono text-[0.7rem] uppercase tracking-[0.08em] text-ink-2";
const totalLabel = "font-mono text-[0.68rem] uppercase tracking-[0.08em] text-ink-3";
const totalValue = "font-display text-[1.9rem] font-bold tracking-[-0.02em] tabular-nums";

export function BrewCalculator() {
  const uid = useId();
  const [grams, setGrams] = useState(20);
  const [ratio, setRatio] = useState<Ratio>(16);
  const plan = brewPlan(grams, ratio);

  return (
    <div
      role="group"
      aria-labelledby="brew-title"
      className="grid gap-[22px] rounded-[4px] bg-surface p-[clamp(20px,3vw,32px)]"
    >
      <div>
        <h3
          id="brew-title"
          className="font-display text-[1.6rem] font-bold leading-[1.05] tracking-[-0.02em] [font-variation-settings:'wdth'_105]"
        >
          Brew it at home
        </h3>
        <p className="mt-1.5 text-[1rem] text-ink-2">A V60 recipe that scales with your dose.</p>
      </div>
      <div className="grid gap-2.5">
        <div className="flex items-baseline justify-between">
          <label htmlFor="brew-g" className={fieldLabel}>Coffee</label>
          <output htmlFor="brew-g" className="font-display text-[1.4rem] font-bold tabular-nums">{grams} g</output>
        </div>
        <input
          type="range"
          id="brew-g"
          min={12}
          max={40}
          step={1}
          value={grams}
          onChange={(e) => setGrams(Number(e.target.value))}
          className="w-full accent-cherry"
        />
      </div>
      <fieldset className="m-0 grid gap-2.5 border-0 p-0">
        <legend className={`${fieldLabel} p-0`}>Ratio</legend>
        <div className="inline-flex justify-self-start rounded-[3px] border border-line-strong p-0.5">
          {RATIOS.map((r) => (
            <span key={r} className="inline-flex">
              <input
                type="radio"
                name={`ratio-${uid}`}
                id={`ratio-${r}`}
                value={r}
                checked={ratio === r}
                onChange={() => setRatio(r)}
                className="peer pointer-events-none absolute opacity-0"
              />
              <label
                htmlFor={`ratio-${r}`}
                className="cursor-pointer rounded-[2px] px-3 py-1.5 font-mono text-[0.8rem] text-ink-2 peer-checked:bg-ink peer-checked:text-bg peer-focus-visible:outline-2 peer-focus-visible:outline-offset-1 peer-focus-visible:outline-cherry"
              >
                1:{r}
              </label>
            </span>
          ))}
        </div>
      </fieldset>
      <dl aria-live="polite" className="flex flex-wrap gap-8 border-y border-line-strong py-3.5">
        <div className="grid gap-0.5"><dt className={totalLabel}>Water</dt><dd className={totalValue}>{plan.waterG} g</dd></div>
        <div className="grid gap-0.5"><dt className={totalLabel}>Water temp</dt><dd className={totalValue}>93 °C</dd></div>
        <div className="grid gap-0.5"><dt className={totalLabel}>Grind</dt><dd className={`${totalValue} pt-2.5 !text-[1.1rem]`}>Like table salt</dd></div>
      </dl>
      <ol className="grid">
        {plan.steps.map((s) => (
          <li key={s.at} className="grid grid-cols-[4.2rem_minmax(0,1fr)] gap-3 border-b border-line py-2 text-[1rem]">
            <time className="pt-0.5 font-mono text-[0.85rem] text-cherry tabular-nums">{s.at}</time>
            <span>{s.text}</span>
          </li>
        ))}
      </ol>
    </div>
  );
}
