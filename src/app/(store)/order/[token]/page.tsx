import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { buttonClass } from "@/components/ui/Button";
import { Pill } from "@/components/ui/Pill";
import { formatMoney } from "@/lib/money";
import { STATUS_LABEL } from "@/lib/status";
import { formatWibDateTime } from "@/lib/time";
import { db } from "@/server/db";
import { getOrderByToken } from "@/server/services/order-view";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Your order · Halimun Coffee Roasters", robots: { index: false } };

export default async function OrderPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const order = await getOrderByToken(db, token);
  if (!order) notFound();

  const code = `HLM-${order.number}`;
  const adminHref = `/admin/login?next=${encodeURIComponent(`/admin/orders?open=${code}`)}`;

  return (
    <section className="wrap grid max-w-[44rem] gap-6 [padding-block:clamp(40px,6vw,88px)]">
      <div className="grid gap-2">
        <p className="font-mono text-[0.75rem] uppercase tracking-[0.1em] text-ink-2">Thank you</p>
        <h1 className="font-display text-[clamp(2rem,4.6vw,3.4rem)] font-[750] leading-[0.98] tracking-[-0.03em] [font-variation-settings:'wdth'_112]">
          Order {code}
        </h1>
        <p className="flex flex-wrap items-center gap-3 text-ink-2">
          <Pill tone={order.status}>{STATUS_LABEL[order.status]}</Pill>
          <span>Placed {formatWibDateTime(order.createdAt)} WIB</span>
        </p>
      </div>
      <ul className="grid border-t border-line">
        {order.items.map((i) => (
          <li key={`${i.name}-${i.size}`} className="flex justify-between gap-3 border-b border-line py-2.5">
            <span>{`${i.name} ${i.size === 1000 ? "1 kg" : `${i.size} g`} × ${i.qty}`}</span>
            <span className="tabular-nums">{formatMoney(i.unitCents * i.qty)}</span>
          </li>
        ))}
      </ul>
      <dl className="grid gap-1">
        <div className="flex justify-between"><dt className="text-ink-2">Subtotal</dt><dd className="tabular-nums">{formatMoney(order.subtotalCents)}</dd></div>
        <div className="flex justify-between"><dt className="text-ink-2">Shipping</dt><dd className="tabular-nums">{order.shippingCents === 0 ? "Free" : formatMoney(order.shippingCents)}</dd></div>
        <div className="flex justify-between font-display text-[1.2rem] font-bold"><dt>Total</dt><dd className="tabular-nums">{formatMoney(order.totalCents)}</dd></div>
      </dl>
      <p className="text-ink-2">No payment was taken. This is a concept project, and demo data resets every day around midnight WIB.</p>
      <div className="flex flex-wrap gap-3">
        <a href={adminHref} className={`${buttonClass("primary", { size: "lg" })} no-underline`}>
          See this order in the admin demo
        </a>
        <Link href="/" className={`${buttonClass("ghost", { size: "lg" })} no-underline`}>Back to the store</Link>
      </div>
    </section>
  );
}
