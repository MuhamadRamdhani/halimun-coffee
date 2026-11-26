// Chart geometry and roast maths for the scroll story, with no DOM access
export const CHART = { x0: 44, x1: 424, y0: 232, y1: 20, tMax: 11, tMin: 80, tTop: 220 } as const;

export const toX = (minutes: number) => CHART.x0 + (minutes / CHART.tMax) * (CHART.x1 - CHART.x0);
export const toY = (tempC: number) =>
  CHART.y0 - ((tempC - CHART.tMin) / (CHART.tTop - CHART.tMin)) * (CHART.y0 - CHART.y1);

export function fromPoint(x: number, y: number): { minutes: number; tempC: number } {
  return {
    minutes: ((x - CHART.x0) / (CHART.x1 - CHART.x0)) * CHART.tMax,
    tempC: CHART.tMin + ((CHART.y0 - y) / (CHART.y0 - CHART.y1)) * (CHART.tTop - CHART.tMin),
  };
}

// Bean temperature samples as [minutes, °C]
export const ROAST_POINTS: [number, number][] = [
  [0, 198], [0.5, 141], [1, 106], [1.5, 92], [2.5, 107], [3.5, 129], [4.5, 150],
  [5.5, 165], [6.5, 178], [7.5, 188], [8.67, 196], [9.5, 201], [10.75, 207],
];

export type RoastEvent = {
  t: number;
  tempC: number;
  label: string;
  labelX: number;
  labelY: number;
  anchor: "start" | "end";
};

export const ROAST_EVENTS: RoastEvent[] = [
  { t: 1.5, tempC: 92, label: "Turning point 1:30", labelX: toX(1.5) + 8, labelY: 225, anchor: "start" },
  { t: 4.5, tempC: 150, label: "Dry end 4:30", labelX: toX(4.5) + 9, labelY: toY(150) + 15, anchor: "start" },
  { t: 8.67, tempC: 196, label: "First crack 8:40", labelX: toX(8.67) - 9, labelY: toY(196) - 12, anchor: "end" },
  { t: 10.75, tempC: 207, label: "Drop 10:45", labelX: CHART.x1, labelY: toY(207) - 14, anchor: "end" },
];

const f = (n: number) => n.toFixed(1);

// Smooth path through points (Catmull-Rom converted to cubic Béziers)
export function smoothPath(p: [number, number][], closed = false): string {
  const n = p.length;
  const at = (i: number) => (closed ? p[(i + n) % n] : p[Math.max(0, Math.min(n - 1, i))]);
  let d = `M${f(p[0][0])},${f(p[0][1])}`;
  const last = closed ? n : n - 1;
  for (let i = 0; i < last; i++) {
    const [p0, p1, p2, p3] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
    const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6];
    const c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
    d += ` C${f(c1[0])},${f(c1[1])} ${f(c2[0])},${f(c2[1])} ${f(p2[0])},${f(p2[1])}`;
  }
  return closed ? d + "Z" : d;
}

export const CURVE_POINTS: [number, number][] = ROAST_POINTS.map(([t, T]) => [toX(t), toY(T)]);
export const CURVE_PATH = smoothPath(CURVE_POINTS);

// Polyline lookup of the same curve so the head can be placed without SVG measuring
const SAMPLES_PER_SEGMENT = 24;
const table = (() => {
  const pts: { x: number; y: number; len: number }[] = [];
  const at = (i: number) => CURVE_POINTS[Math.max(0, Math.min(CURVE_POINTS.length - 1, i))];
  let len = 0;
  for (let i = 0; i < CURVE_POINTS.length - 1; i++) {
    const [p0, p1, p2, p3] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
    const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6];
    const c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
    for (let s = i === 0 ? 0 : 1; s <= SAMPLES_PER_SEGMENT; s++) {
      const u = s / SAMPLES_PER_SEGMENT;
      const v = 1 - u;
      const x = v ** 3 * p1[0] + 3 * v * v * u * c1[0] + 3 * v * u * u * c2[0] + u ** 3 * p2[0];
      const y = v ** 3 * p1[1] + 3 * v * v * u * c1[1] + 3 * v * u * u * c2[1] + u ** 3 * p2[1];
      const prev = pts[pts.length - 1];
      if (prev) len += Math.hypot(x - prev.x, y - prev.y);
      pts.push({ x, y, len });
    }
  }
  return pts;
})();

// Point on the curve at a fraction of its length, like getPointAtLength
export function curvePointAt(progress: number): { x: number; y: number } {
  const total = table[table.length - 1].len;
  const target = Math.min(1, Math.max(0, progress)) * total;
  let i = 1;
  while (i < table.length - 1 && table[i].len < target) i++;
  const a = table[i - 1];
  const b = table[i];
  const span = b.len - a.len || 1;
  const k = (target - a.len) / span;
  return { x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k };
}

export function roastPhase(minutes: number): "Drying" | "Maillard" | "Development" | "Dropped" {
  if (minutes >= 10.7) return "Dropped";
  if (minutes >= 8.67) return "Development";
  if (minutes >= 4.5) return "Maillard";
  return "Drying";
}

// Share of the roast spent after the turning point, used for bean color and Agtron
export function developmentProgress(minutes: number): number {
  return Math.min(1, Math.max(0, (minutes - 1.5) / (10.75 - 1.5)));
}

export function agtronAt(progress: number): number {
  return Math.round(95 - progress * 37);
}

export function formatClock(minutes: number): string {
  let m = Math.floor(minutes);
  let s = Math.round((minutes - m) * 60);
  if (s === 60) {
    m++;
    s = 0;
  }
  return `${m}:${String(s).padStart(2, "0")}`;
}
