"use client";

import { useRef, useState, type FormEvent } from "react";
import { z } from "zod";
import { buttonClass } from "@/components/ui/Button";

const emailSchema = z.email();

// Demo form: validates the address but sends nothing anywhere
export function Newsletter() {
  const input = useRef<HTMLInputElement>(null);
  const [message, setMessage] = useState("");
  const [isError, setIsError] = useState(false);

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    const value = input.current?.value.trim() ?? "";
    if (!value || !emailSchema.safeParse(value).success) {
      setIsError(true);
      setMessage("Enter an email address like name@example.com.");
      input.current?.focus();
      return;
    }
    setIsError(false);
    setMessage("You're on the list. The first email arrives the Monday after the next roast.");
    if (input.current) input.current.value = "";
  };

  return (
    <form noValidate onSubmit={onSubmit} className="grid gap-2.5">
      <label htmlFor="email" className="font-mono text-[0.7rem] uppercase tracking-[0.08em] text-on-deep-2">
        Email
      </label>
      <div className="flex flex-wrap gap-2">
        <input
          ref={input}
          type="email"
          id="email"
          name="email"
          placeholder="name@example.com"
          autoComplete="email"
          required
          className="min-w-0 flex-[1_1_14rem] rounded-[3px] border border-on-deep-line bg-transparent px-[0.9em] py-[0.75em] text-[1rem] text-on-deep [color-scheme:dark] placeholder:text-on-deep-2"
        />
        <button
          type="submit"
          className={`${buttonClass("primary", { size: "lg" })} !bg-cherry-bright !text-[oklch(0.16_0.02_20)]`}
        >
          Subscribe
        </button>
      </div>
      <p
        aria-live="polite"
        className={`min-h-[1.5em] text-[0.95rem] ${isError ? "text-cherry-bright" : "text-on-deep-2"}`}
      >
        {message}
      </p>
    </form>
  );
}
