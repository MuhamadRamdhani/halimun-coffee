import Link from "next/link";
import { buttonClass } from "@/components/ui/Button";

export default function OrderNotFound() {
  return (
    <section className="wrap grid max-w-[44rem] gap-4 [padding-block:clamp(40px,6vw,88px)]">
      <h1 className="font-display text-[clamp(1.8rem,4vw,3rem)] font-[750] leading-[0.98] tracking-[-0.03em] [font-variation-settings:'wdth'_112]">
        Order not found
      </h1>
      <p className="text-ink-2">We couldn&apos;t find this order. Demo data resets every day around midnight WIB.</p>
      <div>
        <Link href="/" className={`${buttonClass("primary", { size: "lg" })} no-underline`}>Back to the store</Link>
      </div>
    </section>
  );
}
