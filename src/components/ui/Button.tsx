import type { ButtonHTMLAttributes } from "react";

type Variant = "primary" | "ghost" | "quiet";

const variants: Record<Variant, string> = {
  primary: "bg-cherry text-on-cherry",
  ghost: "bg-transparent border-line-strong text-ink",
  quiet: "bg-transparent text-ink-2 px-2",
};

export function Button({
  variant = "primary",
  className = "",
  type = "button",
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant }) {
  // Press scale is disabled for reduced-motion users
  return (
    <button
      type={type}
      className={`inline-flex cursor-pointer items-center justify-center gap-2 whitespace-nowrap rounded-[4px] border border-transparent px-3.5 py-2 font-display text-[0.9rem] font-semibold transition-[transform,background-color,border-color,opacity] duration-150 ease-out active:scale-[0.97] motion-reduce:transition-none motion-reduce:active:scale-100 disabled:cursor-not-allowed disabled:opacity-45 disabled:active:scale-100 ${variants[variant]} ${className}`}
      {...props}
    />
  );
}
