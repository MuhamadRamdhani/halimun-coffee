import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { Headline } from "@/components/admin/Headline";
import type { PlanRow } from "@/lib/roast";

const row = (name: string, short: boolean) => ({ name, short }) as PlanRow;
const text = (ui: React.ReactElement) => render(ui).container.textContent;

describe("Headline", () => {
  it("announces roast day", () => {
    const o = { isRoastDay: true, roastDate: "2026-11-30", waitingCount: 9, plan: [row("Gayo", false)] };
    expect(text(<Headline o={o} />)).toBe("Roast day. 9 orders are waiting on this batch.");
  });

  it("names the next roast on other days and lists short stock", () => {
    const o = {
      isRoastDay: false,
      roastDate: "2026-12-07",
      waitingCount: 9,
      plan: [row("Gayo", false), row("Kintamani", true), row("Toraja", true)],
    };
    expect(text(<Headline o={o} />)).toBe(
      "Next roast Mon 7 Dec. 9 orders are waiting so far, and Kintamani, Toraja green stock is short.",
    );
  });
});

describe("Headline plural", () => {
  it("uses the singular for one order", () => {
    const a = { isRoastDay: true, roastDate: "2026-11-30", waitingCount: 1, plan: [] };
    expect(text(<Headline o={a} />)).toBe("Roast day. 1 order is waiting on this batch.");
    const b = { isRoastDay: false, roastDate: "2026-12-07", waitingCount: 1, plan: [] };
    expect(text(<Headline o={b} />)).toBe("Next roast Mon 7 Dec. 1 order is waiting so far.");
  });
});
