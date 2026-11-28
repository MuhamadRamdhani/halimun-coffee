import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { CartProvider } from "@/components/store/CartProvider";
import { CheckoutForm } from "@/components/store/CheckoutForm";
import { ToastProvider } from "@/components/ui/Toast";
import type { PlaceOrderState } from "@/lib/checkout";
import type { StoreProduct } from "@/server/services/store";

const push = vi.fn();
const refresh = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => ({ push, refresh }) }));

const KEY = "halimun-cart-v1";

const gayo: StoreProduct = {
  id: "p1",
  slug: "gayo",
  sortOrder: 1,
  name: "Gayo",
  region: "Aceh",
  coord: "4°38′N",
  altitudeM: 1500,
  process: "Washed",
  varietal: "Ateng",
  roastLevel: 2,
  roastLabel: "Light-medium",
  notes: "Jasmine",
  price250Cents: 1900,
  price1000Cents: 6400,
};

type Action = (prev: PlaceOrderState, fd: FormData) => Promise<PlaceOrderState>;

const renderForm = (action: Action) =>
  render(
    <ToastProvider>
      <CartProvider>
        <CheckoutForm products={[gayo]} action={action} />
      </CartProvider>
    </ToastProvider>,
  );

const withCart = () => localStorage.setItem(KEY, JSON.stringify([{ productId: "p1", size: 250, qty: 2 }]));

beforeEach(() => {
  push.mockReset();
  refresh.mockReset();
});
afterEach(() => localStorage.clear());

describe("CheckoutForm", () => {
  it("renders prefilled defaults, the order summary and the demo warnings", async () => {
    withCart();
    renderForm(async () => ({}));
    expect(await screen.findByLabelText("Name")).toHaveValue("Alex Example");
    expect(screen.getByLabelText("Email")).toHaveValue("alex@example.com");
    expect(screen.getByLabelText("Address")).toHaveValue("Jl. Contoh 1");
    expect(screen.getByLabelText("City")).toHaveValue("Bandung");
    expect(screen.getByLabelText("Postal code")).toHaveValue("40111");
    expect(screen.getByText("This is a public demo. Please don't enter real personal details.")).toBeInTheDocument();
    expect(screen.getByText("No payment is taken. This is a concept project.")).toBeInTheDocument();
    expect(screen.getByText("Gayo 250 g × 2")).toBeInTheDocument();
  });

  it("shows an empty state without a submit button", async () => {
    renderForm(async () => ({}));
    expect(await screen.findByText("Your bag is empty.")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Browse/ })).toHaveAttribute("href", "/#beans");
    expect(screen.queryByRole("button", { name: /Place order/ })).not.toBeInTheDocument();
  });

  it("disables the button while pending and submits once on double click", async () => {
    withCart();
    let finish: (s: PlaceOrderState) => void = () => {};
    const action = vi.fn<Action>(() => new Promise((resolve) => (finish = resolve)));
    renderForm(action);
    const button = await screen.findByRole("button", { name: "Place order" });
    await userEvent.dblClick(button);
    expect(await screen.findByRole("button", { name: "Placing order…" })).toBeDisabled();
    expect(action).toHaveBeenCalledTimes(1);
    finish({ error: "Nope." });
    await waitFor(() => expect(screen.getByRole("button", { name: "Place order" })).toBeEnabled());
  });

  it("sends the cart lines and an idempotency key", async () => {
    withCart();
    const action = vi.fn<Action>(async () => ({}));
    renderForm(action);
    await userEvent.click(await screen.findByRole("button", { name: "Place order" }));
    const fd = action.mock.calls[0][1];
    expect(JSON.parse(String(fd.get("lines")))).toEqual([{ productId: "p1", size: 250, qty: 2 }]);
    expect(String(fd.get("idempotencyKey"))).toMatch(/^[0-9a-f-]{36}$/);
    expect(fd.get("email")).toBe("alex@example.com");
    expect(fd.get("expectedTotalCents")).toBe("3800");
  });

  it("shows notes errors and caps the notes length", async () => {
    withCart();
    renderForm(async () => ({ fieldErrors: { notes: "Too long." } }));
    await userEvent.click(await screen.findByRole("button", { name: "Place order" }));
    expect(await screen.findByText("Too long.")).toBeInTheDocument();
    expect(screen.getByLabelText("Notes (optional)")).toHaveAttribute("maxlength", "300");
  });

  it("refreshes the page when prices changed", async () => {
    withCart();
    renderForm(async () => ({ error: "Prices changed since you opened checkout. Please review your order.", priceChanged: true }));
    await userEvent.click(await screen.findByRole("button", { name: "Place order" }));
    expect(await screen.findByText(/Prices changed/)).toBeInTheDocument();
    await waitFor(() => expect(refresh).toHaveBeenCalled());
  });

  it("shows field errors next to their fields and keeps typed values", async () => {
    withCart();
    renderForm(async () => ({ fieldErrors: { email: "Enter a valid email address." }, error: "Please check your details." }));
    const email = await screen.findByLabelText("Email");
    await userEvent.clear(email);
    await userEvent.type(email, "bad");
    await userEvent.click(screen.getByRole("button", { name: "Place order" }));
    expect(await screen.findByText("Enter a valid email address.")).toBeInTheDocument();
    expect(screen.getByText("Please check your details.")).toBeInTheDocument();
    expect(screen.getByLabelText("Email")).toHaveAttribute("aria-invalid", "true");
    expect(screen.getByLabelText("Email")).toHaveValue("bad");
  });

  it("clears the cart and opens the order page on success", async () => {
    withCart();
    renderForm(async () => ({ token: "tok123" }));
    await userEvent.click(await screen.findByRole("button", { name: "Place order" }));
    expect(await screen.findByText("Opening your order…")).toBeInTheDocument();
    expect(screen.queryByText("Your bag is empty.")).not.toBeInTheDocument();
    await waitFor(() => expect(push).toHaveBeenCalledWith("/order/tok123"));
    await waitFor(() => expect(localStorage.getItem(KEY)).toBe("[]"));
  });
});
