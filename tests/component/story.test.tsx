import { act, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { RoastScene } from "@/components/store/story/RoastScene";
import { Story } from "@/components/store/story/Story";

describe("Story", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("renders three steps and the stage nav", () => {
    render(<Story />);
    expect(screen.getByRole("heading", { name: "Picked red, at 1,450 metres." })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Eleven minutes in a 15 kg drum." })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Rested five days, then it's yours." })).toBeInTheDocument();
    for (const label of ["01 Cherry", "02 Roast", "03 Cup"]) {
      expect(screen.getByText(label)).toBeInTheDocument();
    }
    const steps = document.querySelectorAll("[data-step]");
    expect(steps[0]).toHaveAttribute("data-current", "true");
    expect(steps[1]).not.toHaveAttribute("data-current", "true");
  });

  it("moves the active step with the intersection observer", () => {
    let callback: IntersectionObserverCallback = () => {};
    vi.stubGlobal(
      "IntersectionObserver",
      class {
        constructor(cb: IntersectionObserverCallback) {
          callback = cb;
        }
        observe() {}
        unobserve() {}
        disconnect() {}
      },
    );
    render(<Story />);
    const steps = document.querySelectorAll("[data-step]");
    act(() => {
      callback([{ isIntersecting: true, target: steps[2] } as unknown as IntersectionObserverEntry], {} as IntersectionObserver);
    });
    expect(steps[2]).toHaveAttribute("data-current", "true");
    expect(steps[0]).not.toHaveAttribute("data-current", "true");
    expect(document.querySelectorAll("[data-scene]")[2]).toHaveAttribute("data-active", "true");
    expect(screen.getByText("03 Cup")).toHaveAttribute("data-active", "true");
  });
});

describe("RoastScene", () => {
  it("shows the finished roast at full progress", () => {
    render(<RoastScene active progress={1} />);
    expect(screen.getByText("10:45")).toBeInTheDocument();
    expect(screen.getByText("207 °C")).toBeInTheDocument();
    expect(screen.getByText("Dropped")).toBeInTheDocument();
    expect(screen.getByText("58")).toBeInTheDocument();
  });
  it("keeps the bean badge out of the full-size scene svg rule", () => {
    const { container } = render(<RoastScene active progress={1} />);
    const bean = container.querySelector("svg.bean-svg");
    expect(bean).not.toBeNull();
    expect(bean!.parentElement).not.toHaveClass("scene");
    expect(container.querySelector(".scene > svg:not(.bean-svg)")).not.toBeNull();
  });
  it("shows the charge at zero progress", () => {
    render(<RoastScene active progress={0} />);
    expect(screen.getByText("0:00")).toBeInTheDocument();
    expect(screen.getByText("198 °C")).toBeInTheDocument();
    expect(screen.getByText("Drying")).toBeInTheDocument();
    expect(screen.getByText("95")).toBeInTheDocument();
  });
});
