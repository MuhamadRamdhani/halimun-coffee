import Link from "next/link";
import { ORDER_STATUSES, STATUS_LABEL, type OrderStatus } from "@/lib/status";

const HINT: Record<OrderStatus, string> = {
  new: "Waiting for the next roast",
  roasting: "In the drum or resting",
  packed: "Ready for pickup by courier",
  shipped: "On the way to customers",
};

const ACCENT: Record<OrderStatus, string> = {
  new: "border-st-new bg-st-new/[0.07]",
  roasting: "border-st-roasting bg-st-roasting/[0.07]",
  packed: "border-st-packed bg-st-packed/[0.07]",
  shipped: "border-st-shipped bg-st-shipped/[0.07]",
};

export function Pipeline({ counts }: { counts: Record<OrderStatus, number> }) {
  return (
    <div className="grid min-w-0 content-start gap-3.5 rounded-[6px] border border-line bg-panel p-[18px]">
      <div className="flex flex-wrap items-baseline justify-between gap-3">
        <h2 className="text-base font-bold tracking-[-0.01em]">Order pipeline</h2>
        <p className="text-[0.82rem] text-ink-3">Tap a stage to filter</p>
      </div>
      <div className="grid gap-2">
        {ORDER_STATUSES.map((s) => (
          <Link
            key={s}
            href={`/admin/orders?status=${s}`}
            className={`grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2.5 rounded-[4px] border-l-[3px] px-3 py-2.5 no-underline transition-transform duration-150 active:scale-[0.985] motion-reduce:transition-none motion-reduce:active:scale-100 ${ACCENT[s]}`}
          >
            <span className="font-semibold">
              {STATUS_LABEL[s]}
              <small className="block text-[0.78rem] font-normal text-ink-3">{HINT[s]}</small>
            </span>
            <b className="font-display text-[1.35rem] font-bold tabular-nums">{counts[s]}</b>
          </Link>
        ))}
      </div>
    </div>
  );
}
