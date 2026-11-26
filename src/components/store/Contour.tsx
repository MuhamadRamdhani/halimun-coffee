import { contourRings } from "@/lib/contour";

export function Contour({ seed, altitudeM }: { seed: number; altitudeM: number }) {
  const { paths, summit } = contourRings(seed, altitudeM);
  return (
    <svg
      viewBox="0 0 320 190"
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
      className="absolute inset-0 h-full w-full"
    >
      {paths.map((d) => (
        <path key={d} d={d} fill="none" stroke="var(--line-strong)" strokeWidth={1} />
      ))}
      <circle cx={summit.cx} cy={summit.cy} r={3.5} fill="var(--cherry)" />
    </svg>
  );
}
