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
});
