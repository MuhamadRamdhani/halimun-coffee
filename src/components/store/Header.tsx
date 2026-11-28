"use client";

import type { Ref } from "react";

type HeaderProps = { bagCount: number; onOpenBag: () => void; bagRef?: Ref<HTMLButtonElement> };

const navLink =
  "font-display text-[0.95rem] font-medium text-ink-2 no-underline [@media(hover:hover)]:hover:text-ink";

export function Header({ bagCount, onOpenBag, bagRef }: HeaderProps) {
  return (
    <header className="sticky top-[env(safe-area-inset-top,0px)] z-20 border-b border-line bg-[var(--head-bg)] backdrop-blur-[10px]">
      <div className="wrap flex h-16 items-center gap-3 min-[400px]:gap-6">
        <a
          href="#top"
          className="flex items-baseline gap-2.5 font-display text-[1.25rem] font-extrabold tracking-[-0.02em] no-underline [font-variation-settings:'wdth'_125]"
        >
          Halimun
          <span className="hidden font-mono text-[0.65rem] font-normal uppercase tracking-[0.1em] text-ink-2 [font-variation-settings:normal] min-[721px]:inline">
            Coffee Roasters
          </span>
        </a>
        <nav aria-label="Main" className="ml-auto hidden gap-[22px] min-[721px]:flex">
          <a className={navLink} href="#story">How it&apos;s made</a>
          <a className={navLink} href="#beans">Beans</a>
          <a className={navLink} href="#cafe">Café</a>
        </nav>
        <span
          title="Portfolio concept, not a real business"
          className="ml-auto whitespace-nowrap rounded-[2px] border border-dashed border-line-strong px-1.5 py-1 min-[400px]:px-2 font-mono text-[0.65rem] uppercase tracking-[0.08em] text-ink-2 min-[721px]:ml-0"
        >
          Concept project
        </span>
        <button
          ref={bagRef}
          type="button"
          onClick={onOpenBag}
          aria-label={`Bag, ${bagCount} ${bagCount === 1 ? "item" : "items"}`}
          className="inline-flex cursor-pointer items-center gap-2 rounded-[3px] border-0 bg-ink px-3 py-2 font-display text-[0.95rem] font-semibold text-bg"
        >
          Bag
          <span className="min-w-[1.4em] rounded-[2px] bg-cherry px-[5px] py-px text-center font-mono text-[0.75rem] text-on-cherry">
            {bagCount}
          </span>
        </button>
      </div>
    </header>
  );
}
