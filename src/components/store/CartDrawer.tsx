"use client";

import Link from "next/link";
import type { RefObject } from "react";
import { Drawer } from "@/components/ui/Drawer";
import { buttonClass } from "@/components/ui/Button";
import { formatMoney } from "@/lib/money";
import { orderTotals, type BagSize } from "@/lib/pricing";
import type { StoreProduct } from "@/server/services/store";
import { useCart } from "./CartProvider";

type CartDrawerProps = {
  open: boolean;
  onClose: () => void;
  products: StoreProduct[];
  returnFocusRef?: RefObject<HTMLElement | null>;
};

const sizeLabel = (size: BagSize) => (size === 1000 ? "1 kg" : "250 g");
const stepBtn =
  "grid size-8 cursor-pointer place-items-center rounded-[3px] border border-line-strong font-mono text-[1rem] leading-none disabled:cursor-not-allowed disabled:opacity-40";

export function CartDrawer({ open, onClose, products, returnFocusRef }: CartDrawerProps) {
  const { lines, setQty, remove } = useCart();

  const rows = lines.map((line) => {
    const product = products.find((p) => p.id === line.productId);
    const unitCents = product ? (line.size === 250 ? product.price250Cents : product.price1000Cents) : 0;
    return { line, product, unitCents };
  });
  const available = rows.filter((r) => r.product);
  const totals = orderTotals(available.map((r) => ({ size: r.line.size, qty: r.line.qty, unitCents: r.unitCents })));

  return (
    <Drawer open={open} onClose={onClose} title="Your bag" returnFocusRef={returnFocusRef}>
      {rows.length === 0 ? (
        <div className="grid gap-3 px-5 py-8">
          <p className="text-ink-2">Your bag is empty.</p>
          <Link href="/#beans" onClick={onClose} className="text-cherry underline underline-offset-4">
            Browse this week&apos;s beans
          </Link>
        </div>
      ) : (
        <ul className="px-5">
          {rows.map(({ line, product, unitCents }) => {
            const name = product ? `${product.name} ${sizeLabel(line.size)}` : `Item ${sizeLabel(line.size)}`;
            return (
              <li key={`${line.productId}-${line.size}`} className="grid gap-2 border-b border-line py-4">
                <div className="flex items-baseline justify-between gap-3">
                  <p className="font-display font-semibold">{name}</p>
                  {product ? (
                    <p className="font-display font-bold tabular-nums">{formatMoney(unitCents * line.qty)}</p>
                  ) : (
                    <p className="text-[0.9rem] text-warn">No longer available</p>
                  )}
                </div>
                <div className="flex items-center justify-between gap-3">
                  {product ? (
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        className={stepBtn}
                        aria-label={`Decrease quantity of ${name}`}
                        disabled={line.qty <= 1}
                        onClick={() => setQty(line.productId, line.size, line.qty - 1)}
                      >
                        −
                      </button>
                      <span className="min-w-6 text-center font-mono tabular-nums" aria-live="polite">{line.qty}</span>
                      <button
                        type="button"
                        className={stepBtn}
                        aria-label={`Increase quantity of ${name}`}
                        disabled={line.qty >= 10}
                        onClick={() => setQty(line.productId, line.size, line.qty + 1)}
                      >
                        +
                      </button>
                    </div>
                  ) : (
                    <span />
                  )}
                  <button
                    type="button"
                    aria-label={`Remove ${name}`}
                    onClick={() => remove(line.productId, line.size)}
                    className="cursor-pointer font-mono text-[0.75rem] uppercase tracking-[0.06em] text-ink-2 underline underline-offset-4 hover:text-ink"
                  >
                    Remove
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      )}
      {available.length > 0 && (
        <div className="sticky bottom-0 grid gap-3 border-t border-line bg-bg px-5 py-4">
          <dl className="grid gap-1 text-[1rem]">
            <div className="flex justify-between"><dt className="text-ink-2">Subtotal</dt><dd className="tabular-nums">{formatMoney(totals.subtotal)}</dd></div>
            <div className="flex justify-between"><dt className="text-ink-2">Shipping</dt><dd className="tabular-nums">{totals.shipping === 0 ? "Free" : formatMoney(totals.shipping)}</dd></div>
            <div className="flex justify-between font-display text-[1.2rem] font-bold"><dt>Total</dt><dd className="tabular-nums">{formatMoney(totals.total)}</dd></div>
          </dl>
          <p className="font-mono text-[0.7rem] uppercase tracking-[0.06em] text-ink-3">Free shipping on 2+ bags</p>
          <Link href="/checkout" onClick={onClose} className={`${buttonClass("primary", { size: "lg" })} no-underline`}>
            Checkout
          </Link>
        </div>
      )}
    </Drawer>
  );
}
