"use client";

import { useActionState } from "react";
import { buttonClass } from "@/components/ui/Button";
import { signInDemo, signInWithPassword, type LoginState } from "./actions";

const fieldLabel = "font-mono text-[0.66rem] uppercase tracking-[0.08em] text-ink-2";
const input =
  "w-full rounded-[4px] border border-line-strong bg-bg px-2.5 py-2 text-[1rem] text-ink aria-[invalid=true]:border-cherry";

export function LoginForms({ next }: { next: string }) {
  const [state, action, pending] = useActionState<LoginState, FormData>(signInWithPassword, {});

  return (
    <div className="grid content-center justify-items-start gap-[18px] p-[clamp(28px,5vw,72px)] [&>*]:w-[min(100%,360px)]">
      <h1 className="font-display text-[1.9rem] font-extrabold tracking-[-0.03em] [font-variation-settings:'wdth'_110]">
        Sign in
      </h1>
      <form action={signInDemo} className="grid gap-[18px]">
        <input type="hidden" name="next" value={next} />
        <button type="submit" className={buttonClass("primary", { size: "lg", className: "justify-center" })}>
          Enter the demo as owner
        </button>
        <p className="text-[0.85rem] text-ink-3">No account needed. Demo data resets every day around midnight WIB.</p>
      </form>
      <div className="flex items-center gap-2.5 text-[0.8rem] text-ink-3 before:h-px before:flex-1 before:bg-line-strong after:h-px after:flex-1 after:bg-line-strong">
        or with email
      </div>
      <form action={action} noValidate className="grid gap-[18px]">
        <input type="hidden" name="next" value={next} />
        <div className="grid gap-[5px]">
          <label htmlFor="login-email" className={fieldLabel}>Email</label>
          <input
            id="login-email"
            name="email"
            type="email"
            defaultValue="owner@halimun.demo"
            autoComplete="username"
            className={input}
          />
        </div>
        <div className="grid gap-[5px]">
          <label htmlFor="login-pass" className={fieldLabel}>Password</label>
          <input
            id="login-pass"
            name="password"
            type="password"
            defaultValue="roastday47"
            autoComplete="current-password"
            aria-invalid={state.error ? "true" : undefined}
            aria-describedby={state.error ? "login-err" : undefined}
            className={input}
          />
          {state.error && (
            <p id="login-err" role="alert" className="text-[0.78rem] text-cherry">{state.error}</p>
          )}
        </div>
        <button
          type="submit"
          disabled={pending}
          className={buttonClass("ghost", { size: "lg", className: "justify-center" })}
        >
          {pending ? "Signing in…" : "Sign in"}
        </button>
      </form>
    </div>
  );
}
