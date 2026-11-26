import type { ReactNode } from "react";

export type PillTone = "new" | "roasting" | "packed" | "shipped" | "ok" | "warn";

const tones: Record<PillTone, string> = {
  new: "text-st-new",
  roasting: "text-st-roasting",
  packed: "text-st-packed",
  shipped: "text-st-shipped",
  ok: "text-ok",
  warn: "text-warn",
};

export function Pill({ tone, children }: { tone: PillTone; children: ReactNode }) {
  return (
    <span
      data-tone={tone}
      className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full bg-current/10 px-2 py-[3px] font-display text-[0.78rem] font-semibold ${tones[tone]}`}
    >
      <span aria-hidden className="size-1.5 rounded-full bg-current" />
      {children}
    </span>
  );
}
