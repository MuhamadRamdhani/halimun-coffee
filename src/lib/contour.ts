import { smoothPath } from "./roast-curve";

// Deterministic topographic rings for an origin card, one ring per 200 m
export function contourRings(seed: number, altitudeM: number) {
  const cx = 210 + ((seed * 37) % 50) - 25;
  const cy = 92 + (seed % 3) * 6;
  const rings = Math.round(altitudeM / 200);
  const paths: string[] = [];
  for (let k = 1; k <= rings; k++) {
    const r = k * 15;
    const pts: [number, number][] = [];
    for (let i = 0; i < 40; i++) {
      const a = (i / 40) * Math.PI * 2;
      const rr =
        r *
        (1 + 0.16 * Math.sin(3 * a + seed) + 0.08 * Math.sin(5 * a + seed * 1.7 + k * 0.3) + 0.04 * Math.sin(9 * a + seed * 0.3));
      pts.push([cx + Math.cos(a) * rr * 1.45, cy + Math.sin(a) * rr * 0.8]);
    }
    paths.push(smoothPath(pts, true));
  }
  return { paths, summit: { cx, cy } };
}
