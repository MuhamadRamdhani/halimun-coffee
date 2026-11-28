"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { resetDemoAction } from "@/app/admin/(app)/reset-action";
import { useToast } from "@/components/ui/Toast";

const action =
  "cursor-pointer rounded-[3px] border border-on-deep-line px-2.5 py-1 font-display text-[0.82rem] font-semibold text-on-deep transition-colors hover:border-on-deep-2 disabled:cursor-not-allowed disabled:opacity-45";

const cooldown = (sec: number) => `You can reset again in ${Math.floor(sec / 60)}m ${sec % 60}s.`;

// Sits on the dark sidebar, so colors come from the on-deep tokens
export function ResetDemoButton() {
  const router = useRouter();
  const toast = useToast();
  const [confirming, setConfirming] = useState(false);
  const [message, setMessage] = useState("");
  const [pending, startTransition] = useTransition();

  const run = () => {
    setMessage("");
    startTransition(async () => {
      const res = await resetDemoAction();
      if (res.ok) {
        toast("Demo data reset.");
        setConfirming(false);
        router.refresh();
      } else {
        setMessage(cooldown(res.retryAfterSec));
        setConfirming(false);
      }
    });
  };

  return (
    <div className="grid gap-2">
      {confirming ? (
        <div role="group" aria-label="Confirm reset" className="grid gap-2">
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
      ) : (
        <button
          type="button"
          onClick={() => {
            setMessage("");
            setConfirming(true);
          }}
          className={`${action} justify-self-start`}
        >
          Reset demo data
        </button>
      )}
      {message && <p role="alert" className="text-[0.78rem] text-on-deep">{message}</p>}
    </div>
  );
}
