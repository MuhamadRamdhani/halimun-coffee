import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { BeanEditor } from "@/components/admin/BeanEditor";
import { ToastProvider } from "@/components/ui/Toast";
import type { AdminProduct } from "@/server/services/products";

const save = vi.fn();
const refresh = vi.fn();
vi.mock("@/app/admin/(app)/beans/actions", () => ({ saveProductAction: (...a: unknown[]) => save(...a) }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh }) }));

const gayo: AdminProduct = {
  id: "p1",
  slug: "gayo",
  name: "Gayo",
  region: "Aceh, Sumatra",
  process: "Washed",
  notes: "Jasmine, stone fruit",
  price250Cents: 1900,
  price1000Cents: 6400,
  shelfKg: 2,
  greenStockKg: 18.5,
  active: true,
};
const flores: AdminProduct = { ...gayo, id: "p4", slug: "flores-bajawa", name: "Flores Bajawa", active: false };

function setup() {
  return render(
    <ToastProvider>
      <BeanEditor products={[gayo, flores]} />
    </ToastProvider>,
  );
}

const card = (name: string) => within(screen.getByRole("form", { name }));

beforeEach(() => {
  save.mockReset();
  refresh.mockReset();
});

describe("BeanEditor", () => {
  it("keeps Save disabled until a field changes", async () => {
    setup();
    const g = card("Gayo");
    expect(g.getByRole("button", { name: "Save changes" })).toBeDisabled();
    await userEvent.type(g.getByLabelText("250 g price"), "5");
    expect(g.getByRole("button", { name: "Save changes" })).toBeEnabled();
  });

  it("disables Save again when the change is undone", async () => {
    setup();
    const g = card("Gayo");
    const input = g.getByLabelText("250 g price");
    await userEvent.type(input, "5");
    await userEvent.type(input, "{Backspace}");
    expect(g.getByRole("button", { name: "Save changes" })).toBeDisabled();
  });

  it("labels the switch On sale or Hidden", async () => {
    setup();
    const g = card("Gayo");
    expect(g.getByText("On sale")).toBeInTheDocument();
    await userEvent.click(g.getByRole("checkbox"));
    expect(g.getByText("Hidden")).toBeInTheDocument();
    expect(card("Flores Bajawa").getByText("Hidden")).toBeInTheDocument();
  });

  it("toasts the new price after saving", async () => {
    save.mockResolvedValue({ ok: true });
    setup();
    const g = card("Gayo");
    const input = g.getByLabelText("250 g price");
    await userEvent.clear(input);
    await userEvent.type(input, "20");
    await userEvent.click(g.getByRole("button", { name: "Save changes" }));
    expect(save).toHaveBeenCalledWith("gayo", {
      price250: "20",
      price1000: "64",
      notes: "Jasmine, stone fruit",
      shelfKg: "2",
      active: true,
    });
    expect(await screen.findByText("Saved. Gayo now shows $20 for 250 g on the store.")).toBeInTheDocument();
    expect(refresh).toHaveBeenCalled();
    expect(g.getByRole("button", { name: "Save changes" })).toBeDisabled();
  });

  it("toasts when a bean is hidden", async () => {
    save.mockResolvedValue({ ok: true });
    setup();
    const g = card("Gayo");
    await userEvent.click(g.getByRole("checkbox"));
    await userEvent.click(g.getByRole("button", { name: "Save changes" }));
    expect(await screen.findByText("Gayo is hidden from the store.")).toBeInTheDocument();
  });

  it("shows server field errors and messages and stays dirty", async () => {
    save.mockResolvedValueOnce({ ok: false, fieldErrors: { price1000: "Should not be cheaper than 250 g." } });
    setup();
    const g = card("Gayo");
    await userEvent.type(g.getByLabelText("1 kg price"), "0");
    await userEvent.click(g.getByRole("button", { name: "Save changes" }));
    expect(await g.findByText("Should not be cheaper than 250 g.")).toBeInTheDocument();
    expect(g.getByRole("button", { name: "Save changes" })).toBeEnabled();
    save.mockResolvedValueOnce({ ok: false, message: "Keep at least one bean on sale so the store isn't empty." });
    await userEvent.click(g.getByRole("button", { name: "Save changes" }));
    expect(await g.findByRole("alert")).toHaveTextContent("Keep at least one bean on sale");
  });

  it("shows green stock", () => {
    setup();
    expect(card("Gayo").getByText("Green stock 18.5 kg")).toBeInTheDocument();
  });
});

describe("BeanEditor failures", () => {
  it("toasts instead of throwing when the action rejects", async () => {
    save.mockRejectedValueOnce(new Error("boom"));
    setup();
    const g = card("Gayo");
    await userEvent.type(g.getByLabelText("250 g price"), "5");
    await userEvent.click(g.getByRole("button", { name: "Save changes" }));
    await waitFor(() => expect(screen.getByRole("status")).toHaveTextContent("Something went wrong. Please try again."));
    expect(g.getByRole("button", { name: "Save changes" })).toBeEnabled();
  });
});
