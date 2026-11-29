"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition, type ReactNode } from "react";
import { logBatchAction } from "@/app/admin/(app)/batches/actions";
import { buttonClass } from "@/components/ui/Button";
import { Pill } from "@/components/ui/Pill";
import { useToast } from "@/components/ui/Toast";
import { FAILED } from "@/components/admin/errors";
import { parseDecimal } from "@/lib/money";
import { developmentSeconds, dtrPct, formatMmss, isTypicalDtr, isTypicalLoss, parseMmss, weightLossPct } from "@/lib/roast";
import { batchSchema } from "@/lib/validation";

type Props = {
  products: { id: string; name: string }[];
  defaultProductId: string;
  dayLabel: string;
};

const INITIAL = { greenKg: "12.0", roastedKg: "10.1", firstCrack: "8:40", drop: "10:45", dropTemp: "207", agtron: "58", notes: "" };

const labelCls = "font-mono text-[0.66rem] uppercase tracking-[0.08em] text-ink-2";
const inputCls =
  "w-full rounded-[4px] border border-line-strong bg-bg px-2.5 py-2 text-[1rem] text-ink aria-[invalid=true]:border-cherry";

export function BatchForm({ products, defaultProductId, dayLabel }: Props) {
  const router = useRouter();
  const toast = useToast();
  const [pending, startTransition] = useTransition();
  const [productId, setProductId] = useState(defaultProductId);
  const [values, setValues] = useState(INITIAL);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [message, setMessage] = useState("");

  const set = (key: keyof typeof INITIAL) => (value: string) => {
    setValues((v) => ({ ...v, [key]: value }));
    setErrors((e) => ({ ...e, [key]: "" }));
  };

  const green = parseDecimal(values.greenKg);
  const roasted = parseDecimal(values.roastedKg);
  const fc = parseMmss(values.firstCrack);
  const drop = parseMmss(values.drop);
  const lossOk = green !== null && roasted !== null && green > 0 && roasted > 0 && roasted < green;
  const loss = lossOk ? weightLossPct(green, roasted) : null;
  const devOk = fc !== null && drop !== null && drop > fc;
  const dtr = devOk ? dtrPct(fc, drop) : null;

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    setMessage("");
    const payload = { productId, ...values };
    const check = batchSchema.safeParse(payload);
    if (!check.success) {
      const next: Record<string, string> = {};
      for (const issue of check.error.issues) next[String(issue.path[0])] ??= issue.message;
      setErrors(next);
      document.getElementById(`bf-${Object.keys(next)[0]}`)?.focus();
      return;
    }
    setErrors({});
    startTransition(async () => {
      let res: Awaited<ReturnType<typeof logBatchAction>>;
      try {
        res = await logBatchAction(payload);
      } catch {
        toast(FAILED);
        return;
      }
      if (res.ok) {
        toast(`${res.productName} batch saved: ${res.roastedKg.toFixed(1)} kg roasted. Green stock is now ${res.stockKg.toFixed(1)} kg.`);
        setValues((v) => ({ ...v, notes: "" }));
        // Move on to the next origin, like the mockup
        const i = products.findIndex((p) => p.id === productId);
        setProductId(products[(i + 1) % products.length].id);
        router.refresh();
      } else {
        setErrors(res.fieldErrors ?? {});
        setMessage(res.message ?? "");
      }
    });
  };

  const field = (key: keyof typeof INITIAL, text: string, extra: { numeric?: boolean; inputMode?: "decimal" | "numeric" } = {}): ReactNode => (
    <div className="grid min-w-0 gap-[5px]">
      <label htmlFor={`bf-${key}`} className={labelCls}>{text}</label>
      <input
        id={`bf-${key}`}
        value={values[key]}
        onChange={(e) => set(key)(e.target.value)}
        inputMode={extra.inputMode}
        aria-invalid={errors[key] ? "true" : undefined}
        aria-describedby={errors[key] ? `bf-${key}-err` : undefined}
        className={`${inputCls} font-mono`}
      />
      {errors[key] && <span id={`bf-${key}-err`} className="text-[0.78rem] text-cherry">{errors[key]}</span>}
    </div>
  );

  return (
    <form onSubmit={submit} noValidate className="grid content-start gap-3 rounded-[6px] border border-line bg-panel p-[18px]">
      <div className="flex flex-wrap items-baseline justify-between gap-3">
        <h2 className="text-base font-bold tracking-[-0.01em]">Log a batch</h2>
        <p className="text-[0.82rem] text-ink-3">{dayLabel}</p>
      </div>
      <div className="grid gap-[5px]">
        <label htmlFor="bf-productId" className={labelCls}>Origin</label>
        <select
          id="bf-productId"
          value={productId}
          onChange={(e) => setProductId(e.target.value)}
          aria-invalid={errors.productId ? "true" : undefined}
          className={inputCls}
        >
          {products.map((p) => (
            <option key={p.id} value={p.id}>{p.name}</option>
          ))}
        </select>
        {errors.productId && <span className="text-[0.78rem] text-cherry">{errors.productId}</span>}
      </div>
      <div className="grid grid-cols-2 gap-2.5">
        {field("greenKg", "Green in (kg)", { inputMode: "decimal" })}
        {field("roastedKg", "Roasted out (kg)", { inputMode: "decimal" })}
      </div>
      <div className="grid grid-cols-2 gap-2.5">
        {field("firstCrack", "First crack (m:ss)")}
        {field("drop", "Drop (m:ss)")}
      </div>
      <div className="grid grid-cols-2 gap-2.5">
        {field("dropTemp", "Drop temp (°C)", { inputMode: "numeric" })}
        {field("agtron", "Agtron", { inputMode: "numeric" })}
      </div>
      <div data-testid="calc" aria-live="polite" className="grid grid-cols-2 gap-2.5 rounded-[4px] bg-surface p-3">
        <div className="grid content-start gap-1">
          <span className={labelCls}>Weight loss</span>
          <b className="font-display text-[1.35rem] font-bold tracking-[-0.02em] tabular-nums">{loss === null ? "–" : `${loss.toFixed(1)}%`}</b>
          {loss !== null && (
            <span>
              {isTypicalLoss(loss) ? <Pill tone="ok">Typical</Pill> : <Pill tone="warn">{loss < 14 ? "Light for us" : "Heavy for us"}</Pill>}
            </span>
          )}
        </div>
        <div className="grid content-start gap-1">
          <span className={labelCls}>Development</span>
          <b className="font-display text-[1.35rem] font-bold tracking-[-0.02em] tabular-nums">
            {devOk ? formatMmss(developmentSeconds(fc, drop)) : "–"}
          </b>
          <small className="text-[0.76rem] text-ink-3">{dtr === null ? "Enter both times" : `${dtr.toFixed(1)}% of roast`}</small>
          {dtr !== null && (
            <span>{isTypicalDtr(dtr) ? <Pill tone="ok">Typical</Pill> : <Pill tone="warn">{dtr < 18 ? "Short" : "Long"}</Pill>}</span>
          )}
        </div>
      </div>
      <div className="grid gap-[5px]">
        <label htmlFor="bf-notes" className={labelCls}>Notes</label>
        <textarea
          id="bf-notes"
          value={values.notes}
          onChange={(e) => set("notes")(e.target.value)}
          maxLength={300}
          placeholder="How did it smell at drop? Anything to change next week?"
          className={`${inputCls} min-h-[60px] resize-y`}
        />
      </div>
      {message && <p role="alert" className="text-[0.85rem] text-cherry">{message}</p>}
      <button type="submit" disabled={pending} className={buttonClass("primary")}>Save batch</button>
    </form>
  );
}
