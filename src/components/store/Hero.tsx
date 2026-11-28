"use client";

import { useRef } from "react";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";
import { buttonClass } from "@/components/ui/Button";
import { formatShortDate } from "@/lib/time";
import { RidgeCanvas } from "./RidgeCanvas";

gsap.registerPlugin(useGSAP);

type HeroProps = {
  roastDate: string;
  roastDayNumber: number;
  isRoastDay: boolean;
  originCount: number;
};

const line = "block overflow-hidden pb-[0.04em]";
const inner = "inline-block";

export function Hero({ roastDate, roastDayNumber, isRoastDay, originCount }: HeroProps) {
  const root = useRef<HTMLElement>(null);

  // Intro runs only when motion is allowed; markup is fully visible without it
  useGSAP(
    () => {
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
      gsap.from("[data-line] > span", { yPercent: 105, duration: 1.1, ease: "power4.out", stagger: 0.09, delay: 0.1 });
      // Slide only, no fade: the intro paragraph is the largest paint, so it must not wait for JS to become visible
      gsap.from("[data-rise]", { y: 16, duration: 0.8, ease: "power3.out", delay: 0.1, stagger: 0.08 });
    },
    { scope: root },
  );

  return (
    <section ref={root} id="top" className="relative overflow-hidden">
      <div className="wrap relative z-[2] grid gap-[clamp(24px,3vw,40px)] pt-[clamp(40px,7vw,96px)]">
        <p className="font-mono text-[0.75rem] uppercase tracking-[0.1em] text-ink-2">
          Single-origin Indonesian coffee · Bandung
        </p>
        <h1 className="font-display text-[clamp(2.6rem,9.2vw,8.8rem)] font-extrabold leading-[0.9] tracking-[-0.04em] [font-variation-settings:'wdth'_118]">
          <span data-line className={line}><span className={inner}>Grown in</span></span>
          <span data-line className={line}><span className={inner}>the clouds.</span></span>
          <span data-line className={line}><span className={`${inner} text-cherry`}>Roasted on Monday.</span></span>
        </h1>
        <div
          data-rise
          className="grid items-end justify-between gap-x-12 gap-y-6 min-[821px]:grid-cols-[minmax(0,34rem)_auto]"
        >
          <p className="max-w-[34rem] text-[clamp(1.1rem,1.5vw,1.3rem)] text-ink-2">
            We buy ripe-picked lots from farms above 1,300 metres in Aceh, Bali and Sulawesi. Every Monday we roast
            them in small batches, and every Tuesday we ship.
          </p>
          <div className="flex flex-wrap gap-3">
            <a className={`${buttonClass("primary", { size: "lg" })} no-underline`} href="#beans">Shop this week&apos;s beans</a>
            <a className={`${buttonClass("ghost", { size: "lg" })} no-underline`} href="#story">See how it&apos;s made</a>
          </div>
        </div>
        <dl
          data-rise
          className="flex flex-wrap gap-x-8 gap-y-2 border-t border-line pt-4 font-mono text-[0.75rem] uppercase tracking-[0.06em] text-ink-2 tabular-nums"
        >
          <div className="flex gap-2"><dt className="text-ink-3">Next roast</dt><dd className="text-ink">{isRoastDay ? "Today" : formatShortDate(roastDate)}</dd></div>
          <div className="flex gap-2"><dt className="text-ink-3">Roast day</dt><dd className="text-ink">No. {roastDayNumber}</dd></div>
          <div className="flex gap-2"><dt className="text-ink-3">Origins</dt><dd className="text-ink">{originCount}</dd></div>
        </dl>
      </div>
      <div aria-hidden="true" className="relative mt-[clamp(-40px,-2vw,-8px)] h-[clamp(200px,30vw,400px)]">
        <RidgeCanvas />
        <div className="fog-a pointer-events-none absolute inset-[-10%_-30%]" />
        <div className="fog-b pointer-events-none absolute inset-[-10%_-30%]" />
        <span className="absolute right-[max(var(--gutter),env(safe-area-inset-right,0px))] top-[18%] z-[2] flex items-center gap-2 before:h-px before:w-7 before:bg-ink-3 before:content-[''] font-mono text-[0.75rem] uppercase tracking-[0.06em] text-ink-2">
          Gayo highlands · 1,450 m · 6:10 am
        </span>
      </div>
    </section>
  );
}
