import { describe, expect, it } from "vitest";
import { brewPlan } from "@/lib/brew";

describe("brewPlan", () => {
  it("scales water, bloom and second pour", () => {
    const p = brewPlan(20, 16);
    expect(p.waterG).toBe(320);
    expect(p.bloomG).toBe(40);
    expect(p.secondPourToG).toBe(192);
    expect(p.steps.map((s) => s.at)).toEqual(["0:00", "0:45", "1:30", "3:00"]);
    expect(p.steps[0].text).toBe("Bloom: pour 40 g of water, swirl gently");
    expect(p.steps[1].text).toBe("Pour slowly in circles up to 192 g");
    expect(p.steps[2].text).toBe("Pour again up to 320 g");
    expect(p.steps[3].text).toBe("Drawdown ends around 3:00 – 3:30");
  });
});
