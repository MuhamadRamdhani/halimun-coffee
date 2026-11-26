const NOTES = ["Jasmine", "Lemongrass", "Wild honey"];

export function CupScene({ active }: { active: boolean }) {
  return (
    <div data-scene data-active={active ? "true" : "false"} className="scene scene-cup">
      <svg viewBox="0 0 300 300">
        <defs>
          <radialGradient id="crema" cx="45%" cy="42%" r="60%">
            <stop offset="0%" style={{ stopColor: "oklch(0.62 0.09 60)" }} />
            <stop offset="55%" style={{ stopColor: "oklch(0.45 0.08 50)" }} />
            <stop offset="100%" style={{ stopColor: "oklch(0.28 0.05 40)" }} />
          </radialGradient>
        </defs>
        <circle cx={150} cy={150} r={128} fill="none" stroke="var(--on-deep-line)" strokeWidth={1.5} />
        <rect x={236} y={138} width={48} height={24} rx={12} fill="var(--on-deep)" opacity={0.85} />
        <circle cx={150} cy={150} r={92} fill="var(--on-deep)" opacity={0.9} />
        <circle cx={150} cy={150} r={78} fill="url(#crema)" />
        <path d="M110 132 C 130 118, 168 120, 186 140" fill="none" stroke="oklch(0.75 0.07 70 / 0.5)" strokeWidth={3} strokeLinecap="round" />
        <text
          x={150}
          y={158}
          textAnchor="middle"
          style={{ fontFamily: "var(--font-display)", fontWeight: 800, fontSize: 34, fill: "oklch(0.96 0.02 80)", letterSpacing: -1 }}
        >
          86.5
        </text>
        <text x={150} y={176} textAnchor="middle" className="svg-text" style={{ fill: "oklch(0.92 0.03 80 / 0.8)" }}>
          SCA SCORE
        </text>
      </svg>
      <ul className="flex flex-wrap justify-center gap-2">
        {NOTES.map((n) => (
          <li key={n} className="rounded-full border border-on-deep-line px-3 py-1.5 font-display text-[0.9rem]">{n}</li>
        ))}
      </ul>
    </div>
  );
}
