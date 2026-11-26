import type { ButtonHTMLAttributes } from "react";

type Variant = "primary" | "ghost" | "quiet";
type Size = "md" | "lg";

// Variants own colors and border color; sizes own padding, type size and radius
const variants: Record<Variant, string> = {
  primary:
    "bg-cherry text-on-cherry border-transparent [@media(hover:hover)]:hover:bg-[color-mix(in_oklch,var(--cherry),var(--ink)_14%)]",
  ghost: "bg-transparent border-line-strong text-ink [@media(hover:hover)]:hover:border-ink",
  quiet: "bg-transparent text-ink-2 border-transparent",
};

const sizes: Record<Size, string> = {
  md: "px-3.5 py-2 text-[0.9rem] rounded-[4px] duration-150",
  lg: "px-[1.25em] py-[0.8em] text-[0.95rem] rounded-[3px] duration-250",
};

// Shared classes so links can look like buttons
export function buttonClass(
  variant: Variant = "primary",
  opts: { size?: Size; className?: string } = {},
): string {
  const { size = "md", className = "" } = opts;
  const pad = variant === "quiet" && size === "md" ? "px-2 py-2 text-[0.9rem] rounded-[4px] duration-150" : sizes[size];
  // Press scale is disabled for reduced-motion users
  return `inline-flex cursor-pointer items-center justify-center gap-2 whitespace-nowrap border font-display font-semibold transition-[transform,background-color,border-color,opacity] ease-out active:scale-[0.97] motion-reduce:transition-none motion-reduce:active:scale-100 disabled:cursor-not-allowed disabled:opacity-45 disabled:active:scale-100 ${pad} ${variants[variant]} ${className}`;
}

export function Button({
  variant = "primary",
  className = "",
  type = "button",
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant }) {
  return <button type={type} className={buttonClass(variant, { className })} {...props} />;
}
