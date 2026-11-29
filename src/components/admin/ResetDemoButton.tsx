"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { resetDemoAction } from "@/app/admin/(app)/reset-action";
import { useToast } from "@/components/ui/Toast";
import { FAILED } from "@/components/admin/errors";

const action =
  "cursor-pointer rounded-[3px] border border-on-deep-line px-2.5 py-1 font-display text-[0.82rem] font-semibold text-on-deep transition-colors hover:border-on-deep-2 disabled:cursor-not-allowed disabled:opacity-45";

// The compact variant lives in the scrolling mobile nav, so its panels are fixed sheets that cannot be clipped
const sheet =
  "fixed inset-x-3 bottom-[max(12px,env(safe-area-inset-bottom,0px))] z-50 grid gap-2 rounded-[6px] bg-deep p-4 text-[0.9rem] text-on-deep shadow-pop";

// Icon-only trigger for the pinned mobile actions
const iconButton =
  "grid size-9 cursor-pointer place-items-center rounded-[4px] text-on-deep-2 transition-colors hover:text-on-deep";

const cooldown = (sec: number) => `You can reset again in ${Math.floor(sec / 60)}m ${sec % 60}s.`;

// Sits on the dark sidebar, so colors come from the on-deep tokens
export function ResetDemoButton({ compact = false }: { compact?: boolean }) {
  const router = useRouter();
  const toast = useToast();
  const [confirming, setConfirming] = useState(false);
  const [message, setMessage] = useState("");
  const [pending, startTransition] = useTransition();

  const run = () => {
    setMessage("");
    startTransition(async () => {
      let res: Awaited<ReturnType<typeof resetDemoAction>>;
      try {
        res = await resetDemoAction();
      } catch {
        toast(FAILED);
        setConfirming(false);
        return;
      }
      if (res.ok) {
        toast("Demo data reset.");
        router.refresh();
      } else {
        setMessage(cooldown(res.retryAfterSec));
      }
      setConfirming(false);
    });
  };

  return (
    <div className="grid gap-2">
      {(!confirming || compact) && (
        <button
          type="button"
          aria-label="Reset demo data"
          onClick={() => {
            setMessage("");
            setConfirming(true);
          }}
          className={compact ? iconButton : `${action} justify-self-start whitespace-nowrap`}
        >
          {compact ? (
            <svg viewBox="0 0 24 24" aria-hidden className="size-[18px] fill-none stroke-current stroke-[1.6] [stroke-linecap:round] [stroke-linejoin:round]">
              <path d="M20 12a8 8 0 1 1-2.6-5.9" />
              <path d="M20 4v5h-5" />
            </svg>
          ) : (
            "Reset demo data"
          )}
        </button>
      )}
      {confirming && (
        <div role="group" aria-label="Confirm reset" className={compact ? sheet : "grid gap-2"}>
          <p className="text-on-deep">Reset all demo data?</p>
          <div className="flex gap-2">
            <button type="button" onClick={run} disabled={pending} className={`${action} bg-cherry text-on-cherry`}>
              Reset
            </button>
            <button type="button" onClick={() => setConfirming(false)} disabled={pending} className={action}>
              Cancel
            </button>
          </div>
        </div>
      )}
      {message && (
        <div className={compact ? sheet : "grid gap-2"}>
          <p role="alert" className="text-[0.78rem] text-on-deep">{message}</p>
          {compact && (
            <button type="button" onClick={() => setMessage("")} className={`${action} justify-self-start`}>
              Close
            </button>
          )}
        </div>
      )}
    </div>
  );
}
