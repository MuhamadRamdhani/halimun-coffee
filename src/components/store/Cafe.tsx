import { BrewCalculator } from "./BrewCalculator";

const HOURS: { days: string; hours: string; closed?: boolean }[] = [
  { days: "Monday", hours: "Roasting day, closed", closed: true },
  { days: "Tuesday – Friday", hours: "07:00 – 18:00" },
  { days: "Saturday – Sunday", hours: "08:00 – 20:00" },
];

export function Cafe() {
  return (
    <section
      id="cafe"
      aria-labelledby="cafe-title"
      className="border-t border-line [padding-block:clamp(72px,9vw,140px)]"
    >
      <div className="wrap grid items-start gap-[clamp(40px,6vw,96px)] min-[861px]:grid-cols-2">
        <div className="grid gap-6">
          <p className="font-mono text-[0.75rem] uppercase tracking-[0.1em] text-ink-2">The roastery café</p>
          <h2
            id="cafe-title"
            className="font-display text-[clamp(2rem,4.6vw,3.9rem)] font-[750] leading-[0.98] tracking-[-0.03em] text-balance [font-variation-settings:'wdth'_112]"
          >
            Come in on a Saturday for a free cupping.
          </h2>
          <p className="max-w-[30rem] text-ink-2">
            Our roaster sits behind the bar. Every Saturday at 10:00 we cup the week&apos;s lots side by side, and
            anyone can join. No booking needed, just come early for a spot at the table.
          </p>
          <dl className="grid max-w-[30rem] border-t border-line">
            {HOURS.map((h) => (
              <div key={h.days} className="flex justify-between gap-3 border-b border-line py-2.5">
                <dt className="text-[1rem]">{h.days}</dt>
                <dd className={`font-mono text-[0.9rem] tabular-nums ${h.closed ? "text-cherry" : "text-ink-2"}`}>
                  {h.hours}
                </dd>
              </div>
            ))}
          </dl>
          <p className="select-all font-mono text-[0.9rem]">Jl. Braga 41, Bandung 40111</p>
        </div>
        <BrewCalculator />
      </div>
    </section>
  );
}
