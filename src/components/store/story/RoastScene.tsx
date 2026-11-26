import type { CSSProperties } from "react";
import {
  agtronAt,
  CHART,
  CURVE_PATH,
  curvePointAt,
  developmentProgress,
  formatClock,
  fromPoint,
  ROAST_EVENTS,
  roastPhase,
  toX,
  toY,
} from "@/lib/roast-curve";

const readoutLabel = "font-mono text-[0.65rem] uppercase tracking-[0.08em] text-on-deep-2";
const readoutValue = "font-mono text-[1.05rem] tabular-nums";

// progress is 0..1 along the curve; 1 is the finished roast
export function RoastScene({ active, progress }: { active: boolean; progress: number }) {
  const head = curvePointAt(progress);
  const { minutes, tempC } = fromPoint(head.x, head.y);
  const dev = developmentProgress(minutes);
  const readouts: [string, string][] = [
    ["Time", formatClock(minutes)],
    ["Bean temp", `${Math.round(tempC)} °C`],
    ["Phase", roastPhase(minutes)],
    ["Agtron", String(agtronAt(dev))],
  ];

  return (
    <div data-scene data-active={active ? "true" : "false"} className="scene scene-roast">
      <svg viewBox="0 0 440 264">
        {[100, 150, 200].map((T) => (
          <g key={T}>
            <line x1={CHART.x0} y1={toY(T)} x2={CHART.x1} y2={toY(T)} className="grid-line" />
            <text x={CHART.x0 - 8} y={toY(T) + 3.5} textAnchor="end" className="svg-text">{T}</text>
          </g>
        ))}
        <line x1={CHART.x0} y1={CHART.y0} x2={CHART.x1} y2={CHART.y0} className="grid-line" />
        {[0, 2, 4, 6, 8, 10].map((m) => (
          <text key={m} x={toX(m)} y={CHART.y0 + 18} textAnchor="middle" className="svg-text">{m}</text>
        ))}
        <text x={CHART.x1} y={CHART.y0 + 18} textAnchor="end" className="svg-text">min</text>
        <text x={CHART.x0 - 8} y={CHART.y1 + 2} textAnchor="end" className="svg-text">°C</text>
        <path d={CURVE_PATH} fill="none" stroke="var(--on-deep-line)" strokeWidth={6} strokeLinecap="round" />
        <path
          d={CURVE_PATH}
          pathLength={1}
          fill="none"
          stroke="var(--cherry-bright)"
          strokeWidth={2.5}
          strokeLinecap="round"
          strokeDasharray={1}
          strokeDashoffset={1 - progress}
        />
        {ROAST_EVENTS.map((e) => (
          <g key={e.label}>
            <circle cx={toX(e.t)} cy={toY(e.tempC)} r={4} className="ev-dot" data-hit={minutes >= e.t - 0.05 ? "true" : "false"} />
            <text x={e.labelX} y={e.labelY} textAnchor={e.anchor} className="svg-text strong">{e.label}</text>
          </g>
        ))}
        <circle cx={head.x} cy={head.y} r={5.5} fill="var(--on-deep)" stroke="var(--cherry-bright)" strokeWidth={2} />
      </svg>
      <div className="flex flex-wrap items-center gap-x-6 gap-y-4 border-t border-on-deep-line pt-3">
        <svg className="h-14 w-11 flex-none" viewBox="0 0 44 56" style={{ "--p": dev.toFixed(3) } as CSSProperties}>
          <ellipse className="bean-shape" cx={22} cy={28} rx={18} ry={25} />
          <path d="M22 6 C 14 18, 30 38, 22 50" fill="none" stroke="oklch(0.15 0.02 40 / 0.45)" strokeWidth={2} strokeLinecap="round" />
        </svg>
        {readouts.map(([label, value]) => (
          <dl key={label} className="grid gap-0.5">
            <dt className={readoutLabel}>{label}</dt>
            <dd className={readoutValue}>{value}</dd>
          </dl>
        ))}
      </div>
    </div>
  );
}
