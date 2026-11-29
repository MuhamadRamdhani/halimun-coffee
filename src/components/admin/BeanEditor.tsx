"use client";

import { useRouter } from "next/navigation";
import { useId, useState, useTransition } from "react";
import { saveProductAction } from "@/app/admin/(app)/beans/actions";
import { buttonClass } from "@/components/ui/Button";
import { useToast } from "@/components/ui/Toast";
import { FAILED } from "@/components/admin/errors";
import { formatMoney } from "@/lib/money";
import type { AdminProduct } from "@/server/services/products";

type Values = { price250: string; price1000: string; notes: string; shelfKg: string; active: boolean };

const dollars = (cents: number) => (cents % 100 === 0 ? String(cents / 100) : (cents / 100).toFixed(2));

const toValues = (p: AdminProduct): Values => ({
  price250: dollars(p.price250Cents),
  price1000: dollars(p.price1000Cents),
  notes: p.notes,
  shelfKg: String(p.shelfKg),
  active: p.active,
});

const same = (a: Values, b: Values) =>
  a.price250 === b.price250 && a.price1000 === b.price1000 && a.notes === b.notes && a.shelfKg === b.shelfKg && a.active === b.active;

const labelCls = "font-mono text-[0.66rem] uppercase tracking-[0.08em] text-ink-2";
const inputCls =
  "w-full rounded-[4px] border border-line-strong bg-bg px-2.5 py-2 text-[1rem] text-ink aria-[invalid=true]:border-cherry";

export function BeanEditor({ products }: { products: AdminProduct[] }) {
  return (
    <div className="grid grid-cols-2 gap-4 max-[900px]:grid-cols-[minmax(0,1fr)]">
      {products.map((p) => (
        // Remount when the server values change, so the baseline follows a reset or another tab
        <BeanCard key={`${p.id}:${p.price250Cents}:${p.price1000Cents}:${p.notes}:${p.shelfKg}:${p.active}`} product={p} />
      ))}
    </div>
  );
}

function BeanCard({ product }: { product: AdminProduct }) {
  const router = useRouter();
  const toast = useToast();
  const uid = useId();
  const [pending, startTransition] = useTransition();
  // Baseline is what the server last saved; the form is dirty when values differ from it
  const [baseline, setBaseline] = useState(() => toValues(product));
  const [values, setValues] = useState(baseline);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [message, setMessage] = useState("");

  const dirty = !same(values, baseline);
  const set = <K extends keyof Values>(key: K, value: Values[K]) => {
    setValues((v) => ({ ...v, [key]: value }));
    setErrors((e) => ({ ...e, [key]: "" }));
  };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    setMessage("");
    startTransition(async () => {
      let res: Awaited<ReturnType<typeof saveProductAction>>;
      try {
        res = await saveProductAction(product.slug, values);
      } catch {
        toast(FAILED);
        return;
      }
      if (!res.ok) {
        setErrors(res.fieldErrors ?? {});
        setMessage(res.message ?? "");
        return;
      }
      setErrors({});
      toast(
        !values.active
          ? `${product.name} is hidden from the store.`
          : values.price250 !== baseline.price250
            ? `Saved. ${product.name} now shows ${formatMoney(Math.round(Number(values.price250.replace(",", ".")) * 100))} for 250 g on the store.`
            : `${product.name} saved.`,
      );
      setBaseline(values);
      router.refresh();
    });
  };

  const priceField = (key: "price250" | "price1000", text: string) => (
    <div className="grid min-w-0 gap-[5px]">
      <label htmlFor={`${uid}-${key}`} className={labelCls}>{text}</label>
      <div className="relative">
        <span aria-hidden className="absolute left-2.5 top-1/2 -translate-y-1/2 font-mono text-[0.85rem] text-ink-3">$</span>
        <input
          id={`${uid}-${key}`}
          value={values[key]}
          onChange={(e) => set(key, e.target.value)}
          inputMode="decimal"
          aria-invalid={errors[key] ? "true" : undefined}
          className={`${inputCls} pl-[22px] font-mono`}
        />
      </div>
      {errors[key] && <span className="text-[0.78rem] text-cherry">{errors[key]}</span>}
    </div>
  );

  return (
    <form
      aria-label={product.name}
      onSubmit={submit}
      noValidate
      className="grid min-w-0 content-start gap-3.5 rounded-[6px] border border-line bg-panel p-[18px]"
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <h3 className={`font-display text-[1.7rem] font-extrabold leading-none tracking-[-0.03em] [font-variation-settings:'wdth'_115] ${values.active ? "" : "text-ink-3"}`}>
            {product.name}
          </h3>
          <p className="mt-1 text-[0.82rem] text-ink-3">{product.region} · {product.process}</p>
        </div>
        <label className="inline-flex cursor-pointer items-center gap-2 text-[0.85rem] text-ink-2">
          <input
            type="checkbox"
            checked={values.active}
            onChange={(e) => set("active", e.target.checked)}
            className="relative m-0 h-5 w-[34px] shrink-0 cursor-pointer appearance-none rounded-full bg-line-strong transition-colors duration-150 after:absolute after:left-0.5 after:top-0.5 after:size-4 after:rounded-full after:bg-panel after:shadow-[0_1px_2px_oklch(0_0_0/0.2)] after:transition-transform after:duration-200 after:content-[''] checked:bg-ok checked:after:translate-x-3.5 motion-reduce:transition-none motion-reduce:after:transition-none"
          />
          <span>{values.active ? "On sale" : "Hidden"}</span>
        </label>
      </div>
      <div className="grid grid-cols-2 gap-2.5">
        {priceField("price250", "250 g price")}
        {priceField("price1000", "1 kg price")}
      </div>
      <div className="grid gap-[5px]">
        <label htmlFor={`${uid}-notes`} className={labelCls}>Tasting notes</label>
        <input
          id={`${uid}-notes`}
          value={values.notes}
          onChange={(e) => set("notes", e.target.value)}
          aria-invalid={errors.notes ? "true" : undefined}
          className={inputCls}
        />
        {errors.notes && <span className="text-[0.78rem] text-cherry">{errors.notes}</span>}
      </div>
      <div className="grid gap-[5px]">
        <label htmlFor={`${uid}-shelf`} className={labelCls}>Café shelf (kg)</label>
        <input
          id={`${uid}-shelf`}
          value={values.shelfKg}
          onChange={(e) => set("shelfKg", e.target.value)}
          inputMode="decimal"
          aria-invalid={errors.shelfKg ? "true" : undefined}
          className={`${inputCls} font-mono`}
        />
        {errors.shelfKg && <span className="text-[0.78rem] text-cherry">{errors.shelfKg}</span>}
      </div>
      {message && <p role="alert" className="text-[0.85rem] text-cherry">{message}</p>}
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <small className="font-mono text-[0.8rem] text-ink-3">Green stock {product.greenStockKg.toFixed(1)} kg</small>
        <button type="submit" disabled={!dirty || pending} className={buttonClass("primary")}>
          Save changes
        </button>
      </div>
    </form>
  );
}
