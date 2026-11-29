import type { ReactNode } from "react";

// Shared shell for the 404 and error pages, built from the site tokens
export function StatusPage({ code, title, children }: { code: string; title: string; children: ReactNode }) {
  return (
    <div className="grid min-h-svh place-items-center bg-bg px-[var(--gutter)] py-16 font-display text-ink">
      <div className="grid max-w-[34rem] gap-4">
        <p className="font-mono text-[0.8rem] uppercase tracking-[0.14em] text-ink-3">{code}</p>
        <h1 className="font-body text-[clamp(2rem,6vw,3.2rem)] italic leading-[1.05]">{title}</h1>
        <div className="grid gap-5 text-ink-2">{children}</div>
      </div>
    </div>
  );
}
