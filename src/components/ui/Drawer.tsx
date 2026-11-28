"use client";

import { useEffect, useId, useRef, type ReactNode, type RefObject } from "react";

type DrawerProps = {
  open: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
  // Preferred focus target on close, since some browsers never focus a clicked button
  returnFocusRef?: RefObject<HTMLElement | null>;
};

const FOCUSABLE =
  'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

// Right-side modal panel with focus trap, Escape and scrim close, and scroll lock
export function Drawer({ open, onClose, title, children, returnFocusRef }: DrawerProps) {
  const titleId = useId();
  const panel = useRef<HTMLDivElement>(null);
  const onCloseRef = useRef(onClose);
  const returnRef = useRef(returnFocusRef);

  useEffect(() => {
    onCloseRef.current = onClose;
    returnRef.current = returnFocusRef;
  });

  useEffect(() => {
    if (!open) return;
    const trigger = document.activeElement as HTMLElement | null;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const el = panel.current;
    const focusables = () => Array.from(el?.querySelectorAll<HTMLElement>(FOCUSABLE) ?? []);
    (focusables()[0] ?? el)?.focus();

    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        onCloseRef.current();
        return;
      }
      if (e.key !== "Tab") return;
      const items = focusables();
      if (items.length === 0) {
        e.preventDefault();
        el?.focus();
        return;
      }
      const first = items[0];
      const last = items[items.length - 1];
      const active = document.activeElement;
      if (e.shiftKey && (active === first || active === el)) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && active === last) {
        e.preventDefault();
        first.focus();
      } else if (!el?.contains(active)) {
        e.preventDefault();
        first.focus();
      }
    };
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = previousOverflow;
      (returnRef.current?.current ?? trigger)?.focus();
    };
  }, [open]);

  return (
    <div
      data-open={open ? "true" : "false"}
      aria-hidden={open ? undefined : true}
      inert={!open}
      className="drawer fixed inset-0 z-40"
    >
      <div data-scrim onClick={onClose} className="drawer-scrim absolute inset-0 bg-[oklch(0.12_0.012_165_/_0.5)]" />
      <div
        ref={panel}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        className="drawer-panel absolute inset-y-0 right-0 flex w-[min(420px,100%)] flex-col bg-bg text-ink shadow-pop outline-none [padding-bottom:env(safe-area-inset-bottom,0px)] [padding-right:env(safe-area-inset-right,0px)] [padding-top:env(safe-area-inset-top,0px)]"
      >
        <div className="flex items-center justify-between border-b border-line px-5 py-4">
          <h2 id={titleId} className="font-display text-[1.3rem] font-bold tracking-[-0.02em]">
            {title}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="cursor-pointer rounded-[3px] px-2 py-1 font-mono text-[0.8rem] uppercase text-ink-2 hover:text-ink"
          >
            Close
          </button>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto">{children}</div>
      </div>
    </div>
  );
}
