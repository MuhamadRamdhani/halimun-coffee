import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { ResetDemoButton } from "@/components/admin/ResetDemoButton";
import { ToastProvider } from "@/components/ui/Toast";

const reset = vi.fn();
const refresh = vi.fn();
vi.mock("@/app/admin/(app)/reset-action", () => ({ resetDemoAction: () => reset() }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh }) }));

function setup() {
  return render(
    <ToastProvider>
      <ResetDemoButton />
    </ToastProvider>,
  );
}

beforeEach(() => {
  reset.mockReset();
  refresh.mockReset();
});

describe("ResetDemoButton", () => {
  it("asks for confirmation in the page and Cancel calls nothing", async () => {
    setup();
    expect(screen.queryByText("Reset all demo data?")).toBeNull();
    await userEvent.click(screen.getByRole("button", { name: "Reset demo data" }));
    expect(screen.getByText("Reset all demo data?")).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Cancel" }));
    expect(screen.queryByText("Reset all demo data?")).toBeNull();
    expect(reset).not.toHaveBeenCalled();
  });

  it("resets after confirming and toasts", async () => {
    reset.mockResolvedValue({ ok: true });
    setup();
    await userEvent.click(screen.getByRole("button", { name: "Reset demo data" }));
    await userEvent.click(screen.getByRole("button", { name: "Reset" }));
    expect(reset).toHaveBeenCalledTimes(1);
    await waitFor(() => expect(screen.getByRole("status")).toHaveTextContent("Demo data reset."));
    expect(refresh).toHaveBeenCalled();
    expect(screen.queryByText("Reset all demo data?")).toBeNull();
  });

  it("shows the cooldown when the reset is refused", async () => {
    reset.mockResolvedValue({ ok: false, retryAfterSec: 185 });
    setup();
    await userEvent.click(screen.getByRole("button", { name: "Reset demo data" }));
    await userEvent.click(screen.getByRole("button", { name: "Reset" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("You can reset again in 3m 5s.");
  });

  it("disables the buttons while resetting", async () => {
    let finish: (v: unknown) => void = () => {};
    reset.mockReturnValue(new Promise((r) => (finish = r)));
    setup();
    await userEvent.click(screen.getByRole("button", { name: "Reset demo data" }));
    await userEvent.click(screen.getByRole("button", { name: "Reset" }));
    expect(screen.getByRole("button", { name: "Cancel" })).toBeDisabled();
    finish({ ok: true });
    await waitFor(() => expect(screen.queryByRole("button", { name: "Cancel" })).toBeNull());
  });

  it("compact mode shows the confirm panel as a fixed sheet that fits a phone", async () => {
    reset.mockResolvedValue({ ok: false, retryAfterSec: 65 });
    render(
      <ToastProvider>
        <ResetDemoButton compact />
      </ToastProvider>,
    );
    await userEvent.click(screen.getByRole("button", { name: "Reset demo data" }));
    const panel = screen.getByRole("group", { name: "Confirm reset" });
    expect(panel.className).toContain("fixed");
    expect(panel.className).toContain("inset-x-3");
    await userEvent.click(screen.getByRole("button", { name: "Reset" }));
    const alert = await screen.findByRole("alert");
    expect(alert).toHaveTextContent("You can reset again in 1m 5s.");
    expect(alert.parentElement?.className).toContain("fixed");
    await userEvent.click(screen.getByRole("button", { name: "Close" }));
    expect(screen.queryByRole("alert")).toBeNull();
  });
});

describe("ResetDemoButton failures", () => {
  it("toasts instead of throwing when the reset rejects", async () => {
    reset.mockRejectedValueOnce(new Error("boom"));
    setup();
    await userEvent.click(screen.getByRole("button", { name: "Reset demo data" }));
    await userEvent.click(screen.getByRole("button", { name: "Reset" }));
    await waitFor(() => expect(screen.getByRole("status")).toHaveTextContent("Something went wrong. Please try again."));
    expect(screen.queryByText("Reset all demo data?")).toBeNull();
  });
});
