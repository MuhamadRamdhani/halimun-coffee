import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { WeekChart } from "@/components/admin/WeekChart";

const weeks = [
  { date: "2026-10-12", roastedKg: 20 },
  { date: "2026-10-19", roastedKg: 24.5 },
  { date: "2026-10-26", roastedKg: 22 },
  { date: "2026-11-02", roastedKg: 26 },
  { date: "2026-11-09", roastedKg: 25 },
  { date: "2026-11-16", roastedKg: 28 },
  { date: "2026-11-23", roastedKg: 27 },
  { date: "2026-11-30", roastedKg: 31.2 },
];
const base = { weeks, currentDate: "2026-12-07", currentRoastedKg: 0, currentTargetKg: 18.4 };

const labels = (c: HTMLElement) => [...c.querySelectorAll("text")].map((t) => t.textContent);

describe("WeekChart", () => {
  it("computes y ticks from the data max", () => {
    const { container } = render(<WeekChart {...base} isRoastDay={false} />);
    const ticks = [...container.querySelectorAll("text[data-tick]")].map((t) => t.textContent);
    expect(ticks).toEqual(["0", "10", "20", "30", "40"]);
  });

  it("draws a dashed target rect for the current week", () => {
    const { container } = render(<WeekChart {...base} isRoastDay={false} />);
    expect(container.querySelectorAll("rect[stroke-dasharray]")).toHaveLength(1);
  });

  it("labels the current week Today only on roast day", () => {
    const off = render(<WeekChart {...base} isRoastDay={false} />);
    expect(labels(off.container)).toContain("Mon 7 Dec");
    expect(labels(off.container)).not.toContain("Today");
    off.unmount();
    const on = render(<WeekChart {...base} currentDate="2026-11-30" isRoastDay />);
    expect(labels(on.container)).toContain("Today");
  });

  it("is an accessible image", () => {
    const { container } = render(<WeekChart {...base} isRoastDay={false} />);
    expect(container.querySelector("svg")).toHaveAttribute("role", "img");
  });
});
