import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { Footer } from "@/components/store/Footer";
import { Newsletter } from "@/components/store/Newsletter";

describe("Newsletter", () => {
  it("asks for an email when empty", async () => {
    render(<Newsletter />);
    await userEvent.click(screen.getByRole("button", { name: "Subscribe" }));
    expect(screen.getByText("Enter an email address like name@example.com.")).toBeInTheDocument();
    expect(screen.getByLabelText("Email")).toHaveFocus();
  });

  it("rejects a malformed email", async () => {
    render(<Newsletter />);
    await userEvent.type(screen.getByLabelText("Email"), "nope");
    await userEvent.click(screen.getByRole("button", { name: "Subscribe" }));
    expect(screen.getByText("Enter an email address like name@example.com.")).toBeInTheDocument();
  });

  it("confirms and clears the input on success", async () => {
    render(<Newsletter />);
    await userEvent.type(screen.getByLabelText("Email"), "a@b.co");
    await userEvent.click(screen.getByRole("button", { name: "Subscribe" }));
    expect(
      screen.getByText("You're on the list. The first email arrives the Monday after the next roast."),
    ).toBeInTheDocument();
    expect(screen.getByLabelText("Email")).toHaveValue("");
  });
});

describe("Footer", () => {
  it("carries the concept project disclaimer and roast info", () => {
    render(<Footer roastDate="2026-12-07" roastDayNumber={48} />);
    expect(screen.getByText(/concept project made for a portfolio/)).toBeInTheDocument();
    expect(screen.getByText("Roast day No. 48 · Dec 2026")).toBeInTheDocument();
  });
});
