import Link from "next/link";
import { buttonClass } from "@/components/ui/Button";
import { Pill } from "@/components/ui/Pill";
import { formatMoney } from "@/lib/money";
import { STATUS_LABEL } from "@/lib/status";
import type { Overview } from "@/server/services/overview";

export function LatestOrders({ orders }: { orders: Overview["latest"] }) {
  return (
    <div className="grid min-w-0 content-start gap-3.5 rounded-[6px] border border-line bg-panel p-[18px]">
      <div className="flex flex-wrap items-baseline justify-between gap-3">
        <h2 className="text-base font-bold tracking-[-0.01em]">Latest orders</h2>
        <Link href="/admin/orders" className={buttonClass("quiet")}>All orders →</Link>
      </div>
      <div className="grid">
        {orders.map((o) => (
          <Link
            key={o.number}
            href={`/admin/orders?open=HLM-${o.number}`}
            className="grid grid-cols-[minmax(0,1fr)_auto] gap-x-3 gap-y-0.5 border-b border-line py-2.5 no-underline last:border-b-0"
          >
            <span className="truncate font-semibold">{o.name}</span>
            <span className="font-mono tabular-nums">{formatMoney(o.totalCents)}</span>
            <small className="min-w-0 text-[0.8rem] text-ink-3">HLM-{o.number} · {o.itemsText}</small>
            <Pill tone={o.status}>{STATUS_LABEL[o.status]}</Pill>
          </Link>
        ))}
      </div>
    </div>
  );
}
