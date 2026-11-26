import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { Button } from "@/components/ui/Button";
import { Pill } from "@/components/ui/Pill";
import { ToastProvider, useToast } from "@/components/ui/Toast";

function Trigger() {
  const toast = useToast();
  return <button onClick={() => toast("Saved.")}>go</button>;
}

describe("Pill", () => {
  it("renders children and exposes the tone", () => {
    render(<Pill tone="warn">Low stock</Pill>);
    const el = screen.getByText("Low stock");
    expect(el).toHaveAttribute("data-tone", "warn");
  });
});

describe("useToast", () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it("shows a status message then hides it after 2800 ms", () => {
    render(
      <ToastProvider>
        <Trigger />
      </ToastProvider>,
    );
    fireEvent.click(screen.getByText("go"));
    const status = screen.getByRole("status");
    expect(status).toHaveTextContent("Saved.");
    expect(status).toHaveAttribute("data-show", "true");
    act(() => {
      vi.advanceTimersByTime(2800);
    });
    expect(screen.getByRole("status")).not.toHaveAttribute("data-show", "true");
  });
});

describe("Button", () => {
  it("defaults to type button", () => {
    render(<Button>Go</Button>);
    expect(screen.getByText("Go")).toHaveAttribute("type", "button");
  });

  it("ghost variant owns its border color", () => {
    render(<Button variant="ghost">Ghost</Button>);
    const cls = screen.getByText("Ghost").classList;
    expect(cls.contains("border-line-strong")).toBe(true);
    expect(cls.contains("border-transparent")).toBe(false);
  });
});
