import type { ButtonHTMLAttributes } from "react";

type Variant = "primary" | "ghost" | "quiet";

const variants: Record<Variant, string> = {
  primary: "bg-cherry text-on-cherry border-transparent px-3.5",
  ghost: "bg-transparent border-line-strong text-ink px-3.5",
  quiet: "bg-transparent text-ink-2 border-transparent px-2",
};

// Shared classes so links can look like buttons
export function buttonClass(variant: Variant = "primary", className = ""): string {
  // Variant owns border and padding; base must not set them
  // Press scale is disabled for reduced-motion users
  return `inline-flex cursor-pointer items-center justify-center gap-2 whitespace-nowrap rounded-[4px] border py-2 font-display text-[0.9rem] font-semibold transition-[transform,background-color,border-color,opacity] duration-150 ease-out active:scale-[0.97] motion-reduce:transition-none motion-reduce:active:scale-100 disabled:cursor-not-allowed disabled:opacity-45 disabled:active:scale-100 ${variants[variant]} ${className}`;
}

export function Button({
  variant = "primary",
  className = "",
  type = "button",
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant }) {
  return <button type={type} className={buttonClass(variant, className)} {...props} />;
}
