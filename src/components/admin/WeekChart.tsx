import { formatShortDate } from "@/lib/time";

type Props = {
  weeks: { date: string; roastedKg: number }[];
  currentDate: string;
  currentRoastedKg: number;
  currentTargetKg: number;
  isRoastDay: boolean;
};

const W = 560;
const H = 220;
const L = 34;
const R = 10;
const T = 16;
const B = 30;

// Pick a step that keeps at most five ticks, then round the max up to a whole step
function yTicks(max: number): number[] {
  const step = 10 * Math.ceil(Math.max(max, 1) / 40);
  const top = Math.max(step, Math.ceil(max / step) * step);
  const ticks: number[] = [];
  for (let t = 0; t <= top; t += step) ticks.push(t);
  return ticks;
}

// Day and month only, so nine labels fit the axis
const dayMonth = (date: string) => formatShortDate(date).split(" ").slice(1).join(" ");

const tickText = "font-mono text-[10px]";

export function WeekChart({ weeks, currentDate, currentRoastedKg, currentTargetKg, isRoastDay }: Props) {
  const data = [...weeks.map((w) => ({ label: dayMonth(w.date), kg: w.roastedKg })), {
    label: isRoastDay ? "Today" : dayMonth(currentDate),
    kg: currentRoastedKg,
  }];
  const ticks = yTicks(Math.max(currentTargetKg, ...data.map((d) => d.kg)));
  const max = ticks[ticks.length - 1];
  const n = data.length;
  const slot = (W - L - R) / n;
  const bw = Math.min(34, slot * 0.6);
  const y = (v: number) => H - B - (v / max) * (H - T - B);

  return (
    <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Kilograms roasted per week, last 9 roast days" className="block h-auto w-full overflow-visible">
      {ticks.map((t) => (
        <g key={t}>
          <line x1={L} x2={W - R} y1={y(t)} y2={y(t)} className="stroke-line" strokeWidth={1} />
          <text data-tick x={L - 8} y={y(t) + 3.5} textAnchor="end" className={`${tickText} fill-ink-3`}>{t}</text>
        </g>
      ))}
      {data.map((d, i) => {
        const cx = L + slot * i + slot / 2;
        const x = cx - bw / 2;
        const last = i === n - 1;
        const prev = i === n - 2;
        const fill = last ? "fill-cherry" : prev ? "fill-ink" : "fill-ink-3 opacity-45";
        return (
          <g key={i}>
            {last && (
              <rect
                x={x}
                y={y(currentTargetKg)}
                width={bw}
                height={y(0) - y(currentTargetKg)}
                rx={2}
                fill="none"
                className="stroke-cherry"
                strokeDasharray="3 3"
              />
            )}
            {d.kg > 0 && <rect x={x} y={y(d.kg)} width={bw} height={y(0) - y(d.kg)} rx={2} className={fill} />}
            {(last || prev) && d.kg > 0 && (
              <text x={cx} y={(last ? Math.min(y(d.kg), y(currentTargetKg)) : y(d.kg)) - 6} textAnchor="middle" className="fill-ink font-mono text-[10px]">
                {d.kg.toFixed(1)}
              </text>
            )}
            <text x={cx} y={H - 10} textAnchor="middle" className={`${tickText} ${last && isRoastDay ? "fill-cherry" : "fill-ink-3"}`}>
              {d.label}
            </text>
          </g>
        );
      })}
      <text x={L - 8} y={T - 10} textAnchor="end" className={`${tickText} fill-ink-3`}>kg</text>
    </svg>
  );
}
