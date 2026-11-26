"use client";

import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import { CherryScene } from "./CherryScene";
import { CupScene } from "./CupScene";
import { RoastScene } from "./RoastScene";

gsap.registerPlugin(useGSAP, ScrollTrigger);

const STEPS = [
  {
    num: "01 · Cherry",
    title: "Picked red, at 1,450 metres.",
    body: "In the Gayo highlands the mist sits on the trees until mid-morning. Cool nights slow the cherry down, so the sugars have time to build. Pickers pass each tree up to four times and take only the ripe ones.",
    specs: [["Altitude", "1,450 m"], ["Harvest", "Oct – Jun"], ["Brix at picking", "22°"], ["Farm", "Kebun Pantan, Aceh"]],
  },
  {
    num: "02 · Roast",
    title: "Eleven minutes in a 15 kg drum.",
    body: "We roast to taste the farm, not the fire. Each lot gets its own profile: a gentle drying phase, a steady climb, then we drop the beans about two minutes after first crack.",
    specs: [["Charge", "198 °C"], ["First crack", "8:40"], ["Drop", "10:45 · 207 °C"], ["Colour", "Agtron 58"]],
  },
  {
    num: "03 · Cup",
    title: "Rested five days, then it's yours.",
    body: "Fresh coffee needs a few days to let its CO₂ out. We ship the day after roasting, so the beans reach their peak right as they reach your door.",
    specs: [["Rest", "5 – 7 days"], ["Best within", "6 weeks"], ["Cupping score", "86.5 SCA"], ["Brew", "V60, 1:16"]],
  },
] as const;

const NAV = ["01 Cherry", "02 Roast", "03 Cup"];

export function Story() {
  const root = useRef<HTMLElement>(null);
  const stepRefs = useRef<(HTMLLIElement | null)[]>([]);
  const [active, setActive] = useState(0);
  // Default is the finished roast, so no-JS and reduced motion show the end state
  const [progress, setProgress] = useState(1);

  // Pick the step crossing the middle band of the viewport
  useEffect(() => {
    const els = stepRefs.current.filter((e): e is HTMLLIElement => !!e);
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.isIntersecting) setActive(Number((e.target as HTMLElement).dataset.step));
        }
      },
      { rootMargin: "-48% 0px -48% 0px" },
    );
    els.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, []);

  // Scrub the roast curve with scroll while step two crosses the viewport
  useGSAP(
    () => {
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
      const trigger = stepRefs.current[1];
      if (!trigger) return;
      const state = { p: 0 };
      setProgress(0);
      gsap.to(state, {
        p: 1,
        ease: "none",
        scrollTrigger: { trigger, start: "top 70%", end: "bottom 45%", scrub: 0.5 },
        onUpdate: () => setProgress(state.p),
      });
    },
    { scope: root },
  );

  return (
    <section id="story" ref={root} aria-labelledby="story-title" className="bg-deep text-on-deep [padding-block:clamp(32px,5vw,72px)_clamp(64px,8vw,120px)]">
      <div className="wrap">
        <div className="mb-[clamp(40px,6vw,80px)] grid max-w-[46rem] gap-4">
          <p className="font-mono text-[0.75rem] uppercase tracking-[0.1em] text-on-deep-2">How it&apos;s made</p>
          <h2
            id="story-title"
            className="font-display text-[clamp(2rem,4.6vw,3.9rem)] font-[750] leading-[0.98] tracking-[-0.03em] text-balance [font-variation-settings:'wdth'_112]"
          >
            Three stops between the farm and your cup.
          </h2>
        </div>
        <div className="grid gap-[clamp(32px,5vw,80px)] min-[861px]:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)] max-[860px]:gap-0">
          <ol className="grid">
            {STEPS.map((s, i) => (
              <li
                key={s.num}
                ref={(el) => {
                  stepRefs.current[i] = el;
                }}
                data-step={i}
                data-current={active === i ? "true" : "false"}
                className="story-step"
              >
                <span className="font-mono text-[0.75rem] tracking-[0.1em] text-cherry-bright">{s.num}</span>
                <h3 className="font-display text-[clamp(1.6rem,2.6vw,2.3rem)] font-bold leading-[1.02] tracking-[-0.025em] text-balance [font-variation-settings:'wdth'_105]">
                  {s.title}
                </h3>
                <p className="max-w-[32rem] text-on-deep-2">{s.body}</p>
                <dl className="grid max-w-[32rem] grid-cols-2 border-t border-on-deep-line">
                  {s.specs.map(([dt, dd]) => (
                    <div key={dt} className="grid gap-0.5 border-b border-on-deep-line py-2.5">
                      <dt className="font-mono text-[0.68rem] uppercase tracking-[0.08em] text-on-deep-2">{dt}</dt>
                      <dd className="font-mono text-[0.95rem] tabular-nums">{dd}</dd>
                    </div>
                  ))}
                </dl>
              </li>
            ))}
          </ol>
          <div
            aria-hidden="true"
            className="sticky top-[calc(env(safe-area-inset-top,0px)+88px)] grid h-[min(580px,calc(100svh-120px))] grid-rows-[auto_minmax(0,1fr)] gap-4 self-start overflow-clip rounded-[4px] border border-on-deep-line bg-[color-mix(in_oklch,var(--deep),var(--on-deep)_3%)] p-[clamp(14px,2vw,24px)] max-[860px]:top-[calc(env(safe-area-inset-top,0px)+72px)] max-[860px]:z-[1] max-[860px]:order-first max-[860px]:h-[330px] max-[860px]:bg-deep"
          >
            <ol className="stage-nav grid grid-cols-3 gap-2">
              {NAV.map((label, i) => (
                <li key={label} data-active={active === i ? "true" : "false"}>{label}</li>
              ))}
            </ol>
            <div className="relative min-h-0">
              <CherryScene active={active === 0} />
              <RoastScene active={active === 1} progress={progress} />
              <CupScene active={active === 2} />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
