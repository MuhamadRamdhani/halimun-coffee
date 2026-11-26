// Altitude scale and a cherry branch, drawn at the mockup's coordinates
const AX = 54;
const TOP = 24;
const BOT = 276;
const MAX_M = 2000;
const ym = (m: number) => BOT - (m / MAX_M) * (BOT - TOP);

const CHERRIES: [number, number, number, boolean][] = [
  [268, 162, 15, true], [292, 158, 16, true], [280, 182, 15, true], [306, 178, 14, true],
  [326, 140, 13, false], [262, 140, 12, true], [344, 128, 11, false],
];

export function CherryScene({ active }: { active: boolean }) {
  const farmY = ym(1450);
  return (
    <div data-scene data-active={active ? "true" : "false"} className="scene scene-cherry">
      <svg viewBox="0 0 440 300">
        <line x1={AX} y1={TOP} x2={AX} y2={BOT} className="grid-line" />
        {[0, 500, 1000, 1500, 2000].map((m) => (
          <g key={m}>
            <line x1={AX - 5} y1={ym(m)} x2={AX} y2={ym(m)} className="grid-line" />
            <text x={AX - 10} y={ym(m) + 3.5} textAnchor="end" className="svg-text">{m.toLocaleString("en-US")}</text>
          </g>
        ))}
        <text x={AX} y={TOP - 10} textAnchor="middle" className="svg-text">m</text>
        <rect x={AX + 1} y={ym(1650)} width={386 - AX} height={ym(1250) - ym(1650)} fill="var(--on-deep)" opacity={0.05} />
        <text x={384} y={ym(1650) - 6} textAnchor="end" className="svg-text">cloud line</text>
        <line x1={AX} y1={farmY} x2={250} y2={farmY} stroke="var(--cherry-bright)" strokeDasharray="3 4" strokeWidth={1} />
        <circle cx={AX} cy={farmY} r={4} fill="var(--cherry-bright)" />
        <text x={AX + 12} y={farmY - 8} className="svg-text strong">Farm · 1,450 m</text>
        <path d="M250 150 C 300 120, 350 110, 420 70" fill="none" stroke="var(--on-deep-2)" strokeWidth={3} strokeLinecap="round" />
        <ellipse cx={382} cy={68} rx={30} ry={11} transform="rotate(-35 382 68)" fill="var(--bean-green)" opacity={0.55} />
        <ellipse cx={300} cy={104} rx={28} ry={10} transform="rotate(-60 300 104)" fill="var(--bean-green)" opacity={0.45} />
        {CHERRIES.map(([cx, cy, r, ripe]) => (
          <g key={`${cx}-${cy}`}>
            <circle cx={cx} cy={cy} r={r} fill={ripe ? "var(--cherry-bright)" : "var(--bean-green)"} />
            <circle cx={cx - r * 0.35} cy={cy - r * 0.35} r={r * 0.22} fill="var(--on-deep)" opacity={0.45} />
          </g>
        ))}
        {(
          [
            ["var(--cherry-bright)", "ripe, picked", 222],
            ["var(--bean-green)", "green, left for the next pass", 238],
          ] as const
        ).map(([color, text, y]) => (
          <g key={text}>
            <circle cx={216} cy={y - 3.5} r={4} fill={color} />
            <text x={226} y={y} className="svg-text">{text}</text>
          </g>
        ))}
      </svg>
    </div>
  );
}
