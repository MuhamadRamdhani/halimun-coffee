import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { BatchForm } from "@/components/admin/BatchForm";
import { ToastProvider } from "@/components/ui/Toast";

const save = vi.fn();
vi.mock("@/app/admin/(app)/batches/actions", () => ({ logBatchAction: (...a: unknown[]) => save(...a) }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh: vi.fn() }) }));

const products = [
  { id: "p1", name: "Gayo" },
  { id: "p2", name: "Kintamani" },
];

function setup() {
  return render(
    <ToastProvider>
      <BatchForm products={products} defaultProductId="p1" dayLabel="Roast day 48 · Mon 7 Dec" />
    </ToastProvider>,
  );
}

const field = (name: RegExp | string) => screen.getByLabelText(name);
async function type(el: HTMLElement, value: string) {
  await userEvent.clear(el);
  await userEvent.type(el, value);
}

beforeEach(() => save.mockReset());

describe("BatchForm live calc", () => {
  it("shows weight loss and a Typical pill", async () => {
    setup();
    await type(field(/Green in/), "12");
    await type(field(/Roasted out/), "10.1");
    const calc = screen.getByTestId("calc");
    expect(calc).toHaveTextContent("15.8%");
    expect(calc).toHaveTextContent("Typical");
  });

  it("warns when the loss is outside the typical range", async () => {
    setup();
    await type(field(/Green in/), "12");
    await type(field(/Roasted out/), "11");
    expect(screen.getByTestId("calc")).toHaveTextContent("Light for us");
  });

  it("shows development time and DTR", async () => {
    setup();
    await type(field(/First crack/), "8:40");
    await type(field(/Drop \(m:ss\)/), "10:45");
    const calc = screen.getByTestId("calc");
    expect(calc).toHaveTextContent("2:05");
    expect(calc).toHaveTextContent("19.4% of roast");
  });

  it("shows dashes while the inputs are incomplete", async () => {
    setup();
    await userEvent.clear(field("Drop (m:ss)"));
    expect(screen.getByTestId("calc")).toHaveTextContent("Enter both times");
  });
});

describe("BatchForm submit", () => {
  it("shows the field error and does not call the server", async () => {
    setup();
    await type(field(/Green in/), "12");
    await type(field(/Roasted out/), "12.5");
    await userEvent.click(screen.getByRole("button", { name: "Save batch" }));
    expect(await screen.findByText("Must be less than the green weight.")).toBeInTheDocument();
    expect(field(/Roasted out/)).toHaveAttribute("aria-invalid", "true");
    expect(save).not.toHaveBeenCalled();
  });

  it("saves, toasts and clears the notes", async () => {
    save.mockResolvedValue({ ok: true, productName: "Gayo", roastedKg: 10.1, stockKg: 6.5 });
    setup();
    await type(field(/Notes/), "sweet");
    await userEvent.click(screen.getByRole("button", { name: "Save batch" }));
    expect(save).toHaveBeenCalledWith(expect.objectContaining({ productId: "p1", greenKg: "12.0", notes: "sweet" }));
    await waitFor(() =>
      expect(screen.getByRole("status")).toHaveTextContent("Gayo batch saved: 10.1 kg roasted. Green stock is now 6.5 kg."),
    );
    expect(field(/Notes/)).toHaveValue("");
  });

  it("shows server messages and field errors", async () => {
    save.mockResolvedValueOnce({ ok: false, message: "Only 6.0 kg of green Kintamani left." });
    setup();
    await userEvent.click(screen.getByRole("button", { name: "Save batch" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Only 6.0 kg of green Kintamani left.");
    save.mockResolvedValueOnce({ ok: false, fieldErrors: { agtron: "Enter 25 to 110." } });
    await userEvent.click(screen.getByRole("button", { name: "Save batch" }));
    expect(await screen.findByText("Enter 25 to 110.")).toBeInTheDocument();
  });
});

describe("BatchForm failures", () => {
  it("toasts instead of throwing when the action rejects", async () => {
    save.mockRejectedValueOnce(new Error("boom"));
    setup();
    await userEvent.click(screen.getByRole("button", { name: "Save batch" }));
    await waitFor(() => expect(screen.getByRole("status")).toHaveTextContent("Something went wrong. Please try again."));
  });
});
