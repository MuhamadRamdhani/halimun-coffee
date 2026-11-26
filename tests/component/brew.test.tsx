import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { BrewCalculator } from "@/components/store/BrewCalculator";

describe("BrewCalculator", () => {
  it("shows the default 20 g dose and 320 g water", () => {
    render(<BrewCalculator />);
    expect(screen.getByLabelText("Coffee")).toHaveValue("20");
    expect(screen.getByText("20 g")).toBeInTheDocument();
    expect(screen.getByText("320 g")).toBeInTheDocument();
  });

  it("scales with the slider", () => {
    render(<BrewCalculator />);
    fireEvent.change(screen.getByLabelText("Coffee"), { target: { value: "30" } });
    expect(screen.getByText("480 g")).toBeInTheDocument();
    expect(screen.getByText("Pour slowly in circles up to 288 g")).toBeInTheDocument();
  });

  it("scales with the ratio", () => {
    render(<BrewCalculator />);
    fireEvent.click(screen.getByLabelText("1:15"));
    expect(screen.getByText("300 g")).toBeInTheDocument();
  });

  it("groups the ratio options under a legend", () => {
    render(<BrewCalculator />);
    expect(screen.getByRole("group", { name: "Ratio" })).toBeInTheDocument();
  });
});
