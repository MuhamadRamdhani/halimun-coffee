"use client";

import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Pill } from "@/components/ui/Pill";
import { formatMoney } from "@/lib/money";
import { ORDER_STATUSES, STATUS_LABEL, type OrderStatus } from "@/lib/status";
import { formatWibDateTime } from "@/lib/time";
import type { AdminOrderRow } from "@/server/services/orders";
import { OrderDrawer } from "./OrderDrawer";

type Props = {
  rows: AdminOrderRow[];
  counts: Record<OrderStatus, number>;
  status: OrderStatus | null;
  q: string;
  openNumber: number | null;
  openOrder: AdminOrderRow | null;
};

const itemText = (i: { name: string; size: number; qty: number }) => `${i.qty}× ${i.name} ${i.size === 1000 ? "1 kg" : "250 g"}`;

const th = "whitespace-nowrap border-b border-line-strong pb-2 pr-3 text-left font-mono text-[0.66rem] font-medium uppercase tracking-[0.08em] text-ink-3";
const td = "border-b border-line py-[11px] pr-3 align-middle group-last:border-b-0";

export function OrdersView({ rows, counts, status, q, openNumber, openOrder }: Props) {
  const router = useRouter();
  const pathname = usePathname();
  const [search, setSearch] = useState(q);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const returnRef = useRef<HTMLElement | null>(null);
  // Keep the last opened order so the drawer content stays while it slides out
  const [shown, setShown] = useState<{ n: number; order: AdminOrderRow | null } | null>(null);
  if (openNumber !== null && (shown?.n !== openNumber || shown.order !== openOrder)) {
    setShown({ n: openNumber, order: openOrder });
  }

  useEffect(() => () => clearTimeout(timer.current), []);

  // The URL is the single source of truth for filters and the open order
  const go = (next: { status?: OrderStatus | null; q?: string; open?: number | null }) => {
    const p = new URLSearchParams();
    const s = next.status === undefined ? status : next.status;
    // A pending typed query is carried along, and the stale debounce is dropped so it cannot undo this change
    clearTimeout(timer.current);
    const query = next.q === undefined ? search.trim() : next.q;
    const open = next.open === undefined ? openNumber : next.open;
    if (s) p.set("status", s);
    if (query) p.set("q", query);
    if (open) p.set("open", `HLM-${open}`);
    const qs = p.toString();
    router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
  };

  const onSearch = (value: string) => {
    setSearch(value);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => go({ q: value.trim() }), 300);
  };

  const total = ORDER_STATUSES.reduce((sum, s) => sum + counts[s], 0);
  const chips: { key: OrderStatus | null; label: string; count: number }[] = [
    { key: null, label: "All", count: total },
    ...ORDER_STATUSES.map((s) => ({ key: s, label: STATUS_LABEL[s], count: counts[s] })),
  ];

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2.5">
        <div role="group" aria-label="Filter by status" className="flex flex-wrap gap-1.5">
          {chips.map((c) => (
            <button
              key={c.label}
              type="button"
              aria-pressed={status === c.key}
              onClick={() => go({ status: c.key, open: null })}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-line-strong px-[11px] py-1.5 text-[0.85rem] font-medium text-ink-2 transition-[background-color,color,transform] duration-150 active:scale-[0.97] aria-pressed:border-ink aria-pressed:bg-ink aria-pressed:text-bg motion-reduce:transition-none motion-reduce:active:scale-100"
            >
              {c.label} <span className="font-mono text-[0.72rem] opacity-70">{c.count}</span>
            </button>
          ))}
        </div>
        <label className="relative min-w-0 flex-[0_1_260px]">
          <span className="sr-only">Search orders</span>
          <svg viewBox="0 0 24 24" aria-hidden className="absolute left-2.5 top-1/2 size-[15px] -translate-y-1/2 fill-none stroke-ink-3 stroke-[1.8]">
            <circle cx="11" cy="11" r="6" />
            <path d="m20 20-4.5-4.5" />
          </svg>
          <input
            type="search"
            role="searchbox"
            value={search}
            onChange={(e) => onSearch(e.target.value)}
            placeholder="Search name, city or order ID"
            autoComplete="off"
            className="w-full rounded-[4px] border border-line-strong bg-panel py-2 pl-8 pr-2.5 text-[1rem] text-ink"
          />
        </label>
      </div>

      <div className="grid min-w-0 content-start gap-3.5 rounded-[6px] border border-line bg-panel p-[18px]">
        <div className="-mx-[18px] overflow-x-auto px-[18px]">
          <table className="w-full border-collapse text-[0.9rem]">
            <thead>
              <tr>
                <th className={th}>Order</th>
                <th className={th}>Customer</th>
                <th className={th}>Items</th>
                <th className={`${th} text-right`}>Total</th>
                <th className={th}>Placed</th>
                <th className={th}>Status</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((o) => (
                <tr
                  key={o.number}
                  onClick={(e) => {
                    returnRef.current = e.currentTarget.querySelector("button");
                    go({ open: o.number });
                  }}
                  className="group cursor-pointer transition-colors duration-100 [@media(hover:hover)_and_(pointer:fine)]:hover:bg-surface/50"
                >
                  <td className={`${td} whitespace-nowrap font-mono`}>
                    <button type="button" className="cursor-pointer font-mono underline-offset-2 hover:underline">HLM-{o.number}</button>
                  </td>
                  <td className={td}>
                    <b className="font-semibold">{o.name}</b>
                    <br />
                    <span className="text-[0.82rem] text-ink-3">{o.city}</span>
                  </td>
                  <td className={`${td} min-w-56`}>{o.items.map(itemText).join(", ")}</td>
                  <td className={`${td} whitespace-nowrap text-right font-mono tabular-nums`}>{formatMoney(o.totalCents)}</td>
                  <td className={`${td} whitespace-nowrap font-mono text-[0.82rem] text-ink-2`}>{formatWibDateTime(o.createdAt)}</td>
                  <td className={td}><Pill tone={o.status}>{STATUS_LABEL[o.status]}</Pill></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {rows.length === 0 && (
          <p className="py-7 text-center text-ink-3">No orders match. Clear the search or pick another status.</p>
        )}
      </div>

      <OrderDrawer
        open={openNumber !== null}
        number={shown?.n ?? 0}
        order={shown?.order ?? null}
        onClose={() => go({ open: null })}
        returnFocusRef={returnRef}
      />
    </>
  );
}
