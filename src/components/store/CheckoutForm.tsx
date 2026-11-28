"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useActionState, useEffect, useRef, useState } from "react";
import { buttonClass } from "@/components/ui/Button";
import type { PlaceOrderState } from "@/lib/checkout";
import { formatMoney } from "@/lib/money";
import { orderTotals } from "@/lib/pricing";
import type { StoreProduct } from "@/server/services/store";
import { useCart } from "./CartProvider";

type Action = (prev: PlaceOrderState, formData: FormData) => Promise<PlaceOrderState>;

const FIELDS = [
  { name: "name", label: "Name", type: "text", autoComplete: "name" },
  { name: "email", label: "Email", type: "email", autoComplete: "email" },
  { name: "address", label: "Address", type: "text", autoComplete: "street-address" },
  { name: "city", label: "City", type: "text", autoComplete: "address-level2" },
  { name: "postalCode", label: "Postal code", type: "text", autoComplete: "postal-code" },
] as const;

const DEFAULTS: Record<string, string> = {
  name: "Alex Example",
  email: "alex@example.com",
  address: "Jl. Contoh 1",
  city: "Bandung",
  postalCode: "40111",
  notes: "",
};

const inputClass =
  "w-full rounded-[3px] border border-line-strong bg-transparent px-3 py-2.5 text-[1rem] text-ink aria-[invalid=true]:border-cherry";
const labelClass = "font-mono text-[0.7rem] uppercase tracking-[0.08em] text-ink-2";
const sizeLabel = (size: number) => (size === 1000 ? "1 kg" : "250 g");

export function CheckoutForm({ products, action }: { products: StoreProduct[]; action: Action }) {
  const router = useRouter();
  const { lines, ready, clear } = useCart();
  const [state, formAction, pending] = useActionState(action, {});
  const [values, setValues] = useState(DEFAULTS);
  const [idempotencyKey, setIdempotencyKey] = useState("");
  const handled = useRef(false);

  // One key per page load, so a retried or double submitted request maps to a single order
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setIdempotencyKey(crypto.randomUUID());
  }, []);

  // Re-render the server data so the summary shows the new prices
  useEffect(() => {
    if (state.priceChanged) router.refresh();
  }, [state, router]);

  useEffect(() => {
    if (state.token && !handled.current) {
      handled.current = true;
      clear();
      router.push(`/order/${state.token}`);
    }
  }, [state.token, clear, router]);

  if (state.token) return <p className="text-ink-2">Opening your order…</p>;
  if (!ready) return <p className="text-ink-2">Loading your bag…</p>;

  const rows = lines.map((line) => {
    const product = products.find((p) => p.id === line.productId);
    const unitCents = product ? (line.size === 250 ? product.price250Cents : product.price1000Cents) : 0;
    return { line, product, unitCents };
  });
  const available = rows.filter((r) => r.product);

  if (rows.length === 0) {
    return (
      <div className="grid gap-3">
        <p className="text-ink-2">Your bag is empty.</p>
        <Link href="/#beans" className="text-cherry underline underline-offset-4">
          Browse this week&apos;s beans
        </Link>
      </div>
    );
  }

  const totals = orderTotals(available.map((r) => ({ size: r.line.size, qty: r.line.qty, unitCents: r.unitCents })));
  const fieldErrors = state.fieldErrors ?? {};

  return (
    <form action={formAction} noValidate className="grid gap-10 min-[861px]:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]">
      <input type="hidden" name="lines" value={JSON.stringify(lines)} />
      <input type="hidden" name="idempotencyKey" value={idempotencyKey} />
      <input type="hidden" name="expectedTotalCents" value={totals.total} />
      <div className="grid content-start gap-5">
        <p className="rounded-[3px] border border-dashed border-line-strong px-3 py-2 text-[0.95rem] text-ink-2">
          This is a public demo. Please don&apos;t enter real personal details.
        </p>
        {FIELDS.map((f) => (
          <div key={f.name} className="grid gap-1.5">
            <label htmlFor={`co-${f.name}`} className={labelClass}>{f.label}</label>
            <input
              id={`co-${f.name}`}
              name={f.name}
              type={f.type}
              autoComplete={f.autoComplete}
              value={values[f.name]}
              onChange={(e) => setValues((v) => ({ ...v, [f.name]: e.target.value }))}
              aria-invalid={fieldErrors[f.name] ? "true" : undefined}
              aria-describedby={fieldErrors[f.name] ? `co-${f.name}-err` : undefined}
              className={inputClass}
            />
            {fieldErrors[f.name] && (
              <p id={`co-${f.name}-err`} className="text-[0.9rem] text-cherry">{fieldErrors[f.name]}</p>
            )}
          </div>
        ))}
        <div className="grid gap-1.5">
          <label htmlFor="co-notes" className={labelClass}>Notes (optional)</label>
          <textarea
            id="co-notes"
            name="notes"
            rows={3}
            maxLength={300}
            aria-invalid={fieldErrors.notes ? "true" : undefined}
            aria-describedby={fieldErrors.notes ? "co-notes-err" : undefined}
            value={values.notes}
            onChange={(e) => setValues((v) => ({ ...v, notes: e.target.value }))}
            className={inputClass}
          />
          {fieldErrors.notes && <p id="co-notes-err" className="text-[0.9rem] text-cherry">{fieldErrors.notes}</p>}
        </div>
      </div>
      <aside className="grid content-start gap-4 rounded-[4px] bg-surface p-[clamp(20px,3vw,32px)]">
        <h2 className="font-display text-[1.4rem] font-bold tracking-[-0.02em]">Your order</h2>
        <ul className="grid">
          {rows.map(({ line, product, unitCents }) => (
            <li key={`${line.productId}-${line.size}`} className="flex justify-between gap-3 border-b border-line py-2">
              {product ? (
                <>
                  <span>{`${product.name} ${sizeLabel(line.size)} × ${line.qty}`}</span>
                  <span className="tabular-nums">{formatMoney(unitCents * line.qty)}</span>
                </>
              ) : (
                <span className="text-warn">An item in your bag is no longer available. Remove it in your bag.</span>
              )}
            </li>
          ))}
        </ul>
        <dl className="grid gap-1">
          <div className="flex justify-between"><dt className="text-ink-2">Subtotal</dt><dd className="tabular-nums">{formatMoney(totals.subtotal)}</dd></div>
          <div className="flex justify-between"><dt className="text-ink-2">Shipping</dt><dd className="tabular-nums">{totals.shipping === 0 ? "Free" : formatMoney(totals.shipping)}</dd></div>
          <div className="flex justify-between font-display text-[1.2rem] font-bold"><dt>Total</dt><dd className="tabular-nums">{formatMoney(totals.total)}</dd></div>
        </dl>
        <p className="text-[0.95rem] text-ink-2">No payment is taken. This is a concept project.</p>
        {state.error && (
          <p role="alert" className="text-[0.95rem] text-cherry">{state.error}</p>
        )}
        <button
          type="submit"
          disabled={pending || available.length === 0}
          className={buttonClass("primary", { size: "lg", className: "justify-center" })}
        >
          {pending ? "Placing order…" : "Place order"}
        </button>
      </aside>
    </form>
  );
}
