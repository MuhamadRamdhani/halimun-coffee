"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition, type RefObject } from "react";
import { moveOrderAction } from "@/app/admin/(app)/orders/actions";
import { buttonClass } from "@/components/ui/Button";
import { Drawer } from "@/components/ui/Drawer";
import { Pill } from "@/components/ui/Pill";
import { useToast } from "@/components/ui/Toast";
import { FAILED } from "@/components/admin/errors";
import { formatMoney } from "@/lib/money";
import { nextStatus, ORDER_STATUSES, prevStatus, STATUS_LABEL, type OrderStatus } from "@/lib/status";
import { formatWibDateTime } from "@/lib/time";
import type { AdminOrderRow } from "@/server/services/orders";

const GONE = "This order no longer exists. Demo data may have been reset.";

const NEXT_VERB: Record<OrderStatus, string | null> = {
  new: "Start roasting",
  roasting: "Mark as packed",
  packed: "Mark as shipped",
  shipped: null,
};

const label = "font-mono text-[0.7rem] uppercase tracking-[0.08em] text-ink-3";

type Props = {
  open: boolean;
  number: number;
  order: AdminOrderRow | null;
  onClose: () => void;
  returnFocusRef: RefObject<HTMLElement | null>;
};

export function OrderDrawer({ open, number, order, onClose, returnFocusRef }: Props) {
  const router = useRouter();
  const toast = useToast();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<{ number: number; message: string } | null>(null);

  const move = (to: OrderStatus) => {
    if (!order) return;
    setError(null);
    startTransition(async () => {
      let res: Awaited<ReturnType<typeof moveOrderAction>>;
      try {
        res = await moveOrderAction(order.number, order.status, to);
      } catch {
        toast(FAILED);
        router.refresh();
        return;
      }
      if (res.ok) toast(`HLM-${order.number} moved to ${STATUS_LABEL[res.status]}.`);
      else setError({ number: order.number, message: res.message });
      router.refresh();
    });
  };

  const idx = order ? ORDER_STATUSES.indexOf(order.status) : -1;
  const prev = order ? prevStatus(order.status) : null;
  const next = order ? nextStatus(order.status) : null;
  const verb = order ? NEXT_VERB[order.status] : null;
  const shownError = error && error.number === order?.number ? error.message : null;

  return (
    <Drawer open={open} onClose={onClose} title={`HLM-${number}`} returnFocusRef={returnFocusRef}>
      {!order ? (
        open && <p role="alert" className="p-5 text-ink-2">{GONE}</p>
      ) : (
        <div className="grid gap-[22px] p-5 font-display text-[0.95rem]">
          <div className="justify-self-start">
            <Pill tone={order.status}>{STATUS_LABEL[order.status]}</Pill>
          </div>
          <ol aria-label="Progress" className="grid grid-cols-4 gap-1.5">
            {ORDER_STATUSES.map((s, i) => (
              <li
                key={s}
                aria-current={i === idx ? "step" : undefined}
                className={`grid gap-1.5 text-[0.78rem] before:h-1 before:rounded-[2px] before:content-[''] ${
                  i < idx ? "text-ink before:bg-ink" : i === idx ? "font-bold text-ink before:bg-cherry" : "text-ink-3 before:bg-line-strong"
                }`}
              >
                {STATUS_LABEL[s]}
              </li>
            ))}
          </ol>
          <dl className="grid grid-cols-2 gap-3.5">
            <div className="grid gap-1">
              <dt className={label}>Customer</dt>
              <dd>{order.name}</dd>
            </div>
            <div className="grid gap-1">
              <dt className={label}>Placed</dt>
              <dd className="font-mono text-[0.88rem]">{formatWibDateTime(order.createdAt)}</dd>
            </div>
            <div className="col-span-2 grid gap-1">
              <dt className={label}>Email</dt>
              <dd className="break-all">{order.email}</dd>
            </div>
            <div className="col-span-2 grid gap-1">
              <dt className={label}>Ship to</dt>
              <dd>{order.source === "store" ? order.address : `${order.address}, ${order.city}`}</dd>
            </div>
          </dl>
          <div className="grid gap-2">
            <span className={label}>Items</span>
            <ul className="grid border-t border-line">
              {order.items.map((i, n) => (
                <li key={n} className="flex justify-between gap-3 border-b border-line py-[9px]">
                  <span>
                    {i.qty}× {i.name} {i.size === 1000 ? "1 kg" : "250 g"}
                    <small className="block text-[0.78rem] text-ink-3">{formatMoney(i.unitCents)} each</small>
                  </span>
                  <span className="font-mono tabular-nums">{formatMoney(i.unitCents * i.qty)}</span>
                </li>
              ))}
            </ul>
          </div>
          <div className="grid gap-1 tabular-nums">
            <div className="flex justify-between text-ink-2"><span>Subtotal</span><span className="font-mono">{formatMoney(order.subtotalCents)}</span></div>
            <div className="flex justify-between text-ink-2">
              <span>Shipping{order.shippingCents === 0 ? " (2+ bags, free)" : ""}</span>
              <span className="font-mono">{formatMoney(order.shippingCents)}</span>
            </div>
            <div className="flex justify-between border-t border-line-strong pt-1.5 text-[1.05rem] font-bold text-ink">
              <span>Total</span><span className="font-mono">{formatMoney(order.totalCents)}</span>
            </div>
          </div>
          <p className="text-[0.82rem] text-ink-3">Payment is not part of this concept. Orders arrive from the store without payment.</p>
          {shownError && <p role="alert" className="text-[0.85rem] text-cherry">{shownError}</p>}
          <div className="flex flex-wrap justify-end gap-2.5 border-t border-line pt-3.5">
            {prev && (
              <button type="button" disabled={pending} onClick={() => move(prev)} className={buttonClass("quiet")}>
                Move back to {STATUS_LABEL[prev]}
              </button>
            )}
            {verb && next ? (
              <button type="button" disabled={pending} onClick={() => move(next)} className={buttonClass("primary")}>
                {verb}
              </button>
            ) : (
              <Pill tone="shipped">Delivered to courier</Pill>
            )}
          </div>
        </div>
      )}
    </Drawer>
  );
}
