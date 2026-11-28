import { formatShortDate } from "@/lib/time";
import type { Overview } from "@/server/services/overview";

// Roast day vs next roast copy, with short green stock called out before the final period
export function Headline({ o }: { o: Pick<Overview, "isRoastDay" | "roastDate" | "waitingCount" | "plan"> }) {
  const short = o.plan.filter((p) => p.short).map((p) => p.name);
  const tail = short.length ? `, and ${short.join(", ")} green stock is short` : "";
  const one = o.waitingCount === 1;
  const waiting = <em className="not-italic text-cherry">{o.waitingCount} {one ? "order" : "orders"}</em>;
  const are = one ? "is" : "are";

  return (
    <h2 className="max-w-[34ch] text-balance font-display text-[clamp(1.3rem,2.2vw,1.7rem)] font-bold leading-[1.15] tracking-[-0.02em] [font-variation-settings:'wdth'_105]">
      {o.isRoastDay ? (
        <>Roast day. {waiting} {are} waiting on this batch{tail}.</>
      ) : (
        <>Next roast {formatShortDate(o.roastDate)}. {waiting} {are} waiting so far{tail}.</>
      )}
    </h2>
  );
}
