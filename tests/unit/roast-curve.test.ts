import { describe, expect, it } from "vitest";
import {
  agtronAt,
  CHART,
  curvePointAt,
  developmentProgress,
  formatClock,
  fromPoint,
  ROAST_EVENTS,
  ROAST_POINTS,
  roastPhase,
  smoothPath,
  toX,
  toY,
} from "@/lib/roast-curve";

describe("roast-curve scale", () => {
  it("maps minutes and temperature to chart coordinates", () => {
    expect(toX(0)).toBe(44);
    expect(toX(11)).toBe(424);
    expect(toY(220)).toBe(20);
    expect(toY(80)).toBe(232);
    expect(CHART.tMax).toBe(11);
  });
  it("inverts a point", () => {
    const p = fromPoint(toX(8.67), toY(196));
    expect(p.minutes).toBeCloseTo(8.67, 5);
    expect(p.tempC).toBeCloseTo(196, 5);
  });
});

describe("roast phases and color", () => {
  it("names the phase", () => {
    expect(roastPhase(2)).toBe("Drying");
    expect(roastPhase(5)).toBe("Maillard");
    expect(roastPhase(9)).toBe("Development");
    expect(roastPhase(10.75)).toBe("Dropped");
  });
  it("runs agtron from 95 down to 58", () => {
    expect(agtronAt(0)).toBe(95);
    expect(agtronAt(1)).toBe(58);
  });
  it("clamps development progress", () => {
    expect(developmentProgress(0)).toBe(0);
    expect(developmentProgress(10.75)).toBe(1);
  });
  it("formats the clock", () => {
    expect(formatClock(10.75)).toBe("10:45");
    expect(formatClock(0)).toBe("0:00");
  });
});

describe("curve geometry", () => {
  it("builds a smooth path starting at the first point", () => {
    const pts = ROAST_POINTS.map(([t, T]) => [toX(t), toY(T)] as [number, number]);
    expect(smoothPath(pts).startsWith("M44.0,")).toBe(true);
    expect(smoothPath(pts, true).endsWith("Z")).toBe(true);
  });
  it("walks the curve from start to drop", () => {
    const start = curvePointAt(0);
    const end = curvePointAt(1);
    expect(start.x).toBeCloseTo(toX(0), 5);
    expect(end.x).toBeCloseTo(toX(10.75), 5);
    expect(end.y).toBeCloseTo(toY(207), 5);
    expect(curvePointAt(0.5).x).toBeGreaterThan(start.x);
  });
  it("lists the four chart events", () => {
    expect(ROAST_EVENTS.map((e) => e.label)).toEqual([
      "Turning point 1:30",
      "Dry end 4:30",
      "First crack 8:40",
      "Drop 10:45",
    ]);
  });
});
