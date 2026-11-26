import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { Header } from "@/components/store/Header";
import { Hero } from "@/components/store/Hero";

describe("Hero", () => {
  it("renders the headline and roast meta", () => {
    render(<Hero roastDate="2026-12-07" roastDayNumber={48} isRoastDay={false} originCount={3} />);
    expect(screen.getByText("Grown in")).toBeInTheDocument();
    expect(screen.getByText("the clouds.")).toBeInTheDocument();
    expect(screen.getByText("Roasted on Monday.")).toBeInTheDocument();
    expect(screen.getByText("Mon 7 Dec")).toBeInTheDocument();
    expect(screen.getByText(/No\. 48/)).toBeInTheDocument();
    const origins = screen.getByText("Origins").parentElement!;
    expect(within(origins).getByText("3")).toBeInTheDocument();
  });

  it("says Today on roast day", () => {
    render(<Hero roastDate="2026-11-30" roastDayNumber={47} isRoastDay originCount={3} />);
    expect(screen.getByText("Today")).toBeInTheDocument();
  });
});

describe("Header", () => {
  it("shows the concept tag and bag count", () => {
    render(<Header bagCount={2} onOpenBag={() => {}} />);
    expect(screen.getByText("Concept project")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Bag, 2 items" })).toBeInTheDocument();
  });
});
