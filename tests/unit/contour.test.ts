import { describe, expect, it } from "vitest";
import { contourRings } from "@/lib/contour";

describe("contourRings", () => {
  it("draws one ring per 200 m and is deterministic", () => {
    const a = contourRings(3, 1500);
    expect(a.paths).toHaveLength(8);
    expect(contourRings(3, 1500)).toEqual(a);
    expect(a.paths[0].startsWith("M")).toBe(true);
    expect(a.paths[0].endsWith("Z")).toBe(true);
  });
  it("moves the summit with the seed", () => {
    expect(contourRings(7, 1300).summit).not.toEqual(contourRings(3, 1300).summit);
    expect(contourRings(7, 1300).paths).toHaveLength(7);
  });
});
