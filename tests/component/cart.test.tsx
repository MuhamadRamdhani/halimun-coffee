import { fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it } from "vitest";
import { BeanGrid } from "@/components/store/BeanGrid";
import { CartProvider, useCart } from "@/components/store/CartProvider";
import { StoreHeader } from "@/components/store/StoreHeader";
import { ToastProvider } from "@/components/ui/Toast";
import type { StoreProduct } from "@/server/services/store";

const KEY = "halimun-cart-v1";

const gayo: StoreProduct = {
  id: "p1",
  slug: "gayo",
  sortOrder: 1,
  name: "Gayo",
  region: "Aceh, Sumatra",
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

function Probe() {
  const cart = useCart();
  return (
    <div>
      <span data-testid="count">{cart.count}</span>
      <span data-testid="lines">{JSON.stringify(cart.lines)}</span>
      <button onClick={() => cart.add("p1", 250)}>add</button>
      <button onClick={() => cart.setQty("p1", 250, 99)}>big</button>
    </div>
  );
}

const wrap = (ui: React.ReactNode) => (
  <ToastProvider>
    <CartProvider>{ui}</CartProvider>
  </ToastProvider>
);

afterEach(() => localStorage.clear());

describe("cart state", () => {
  it("merges the same product and size into one line", async () => {
    render(wrap(<Probe />));
    await userEvent.click(screen.getByText("add"));
    await userEvent.click(screen.getByText("add"));
    expect(screen.getByTestId("count")).toHaveTextContent("2");
    expect(JSON.parse(screen.getByTestId("lines").textContent!)).toEqual([{ productId: "p1", size: 250, qty: 2 }]);
  });

  it("caps quantity at 10", async () => {
    render(wrap(<Probe />));
    await userEvent.click(screen.getByText("add"));
    await userEvent.click(screen.getByText("big"));
    expect(screen.getByTestId("count")).toHaveTextContent("10");
  });

  it("restores lines from storage after a reload", async () => {
    const first = render(wrap(<Probe />));
    await userEvent.click(screen.getByText("add"));
    first.unmount();
    render(wrap(<Probe />));
    expect(await screen.findByText("1", { selector: "[data-testid=count]" })).toBeInTheDocument();
  });

  it("falls back to an empty cart on corrupt storage", () => {
    localStorage.setItem(KEY, "{not json");
    render(wrap(<Probe />));
    expect(screen.getByTestId("count")).toHaveTextContent("0");
  });

  it("drops invalid stored lines", async () => {
    localStorage.setItem(
      KEY,
      JSON.stringify([
        { productId: "p1", size: 250, qty: 2 },
        { productId: "p1", size: 500, qty: 1 },
        { productId: "p2", size: 250, qty: 0 },
        { nope: true },
      ]),
    );
    render(wrap(<Probe />));
    expect(await screen.findByText("2", { selector: "[data-testid=count]" })).toBeInTheDocument();
    expect(JSON.parse(screen.getByTestId("lines").textContent!)).toHaveLength(1);
  });
});

describe("cart drawer", () => {
  it("flags unavailable products and ignores them in the subtotal", async () => {
    localStorage.setItem(
      KEY,
      JSON.stringify([
        { productId: "p1", size: 250, qty: 1 },
        { productId: "gone", size: 1000, qty: 1 },
      ]),
    );
    render(wrap(<StoreHeader products={[gayo]} />));
    await userEvent.click(await screen.findByRole("button", { name: "Bag, 2 items" }));
    const dialog = screen.getByRole("dialog", { name: "Your bag" });
    expect(within(dialog).getByText("No longer available")).toBeInTheDocument();
    const totals = within(dialog).getByText("Subtotal").closest("dl")!;
    expect(within(totals).getByText("Subtotal").nextSibling).toHaveTextContent("$19");
    expect(within(totals).getByText("Shipping").nextSibling).toHaveTextContent("$4");
    expect(within(totals).getByText("Total").nextSibling).toHaveTextContent("$23");
    expect(within(dialog).getByText("Free shipping on 2+ bags")).toBeInTheDocument();
    expect(within(dialog).getByRole("link", { name: "Checkout" })).toHaveAttribute("href", "/checkout");
  });

  it("closes the bag when Checkout is chosen so the form is not covered", async () => {
    window.localStorage.setItem(KEY, JSON.stringify([{ productId: "p1", size: 250, qty: 1 }]));
    render(wrap(<StoreHeader products={[gayo]} />));
    await userEvent.click(await screen.findByRole("button", { name: /^Bag, / }));
    const dialog = screen.getByRole("dialog", { name: "Your bag" });
    await userEvent.click(within(dialog).getByRole("link", { name: "Checkout" }));
    expect(dialog.parentElement).toHaveAttribute("data-open", "false");
  });

  it("closes on Escape and returns focus to the Bag button", async () => {
    render(wrap(<StoreHeader products={[gayo]} />));
    const bag = screen.getByRole("button", { name: /^Bag, / });
    await userEvent.click(bag);
    expect(screen.getByRole("dialog")).toBeInTheDocument();
    await userEvent.keyboard("{Escape}");
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(bag).toHaveFocus();
  });

  it("returns focus to the Bag button even if it never had focus", async () => {
    render(wrap(<StoreHeader products={[gayo]} />));
    const bag = screen.getByRole("button", { name: /^Bag, / });
    expect(bag).not.toHaveFocus();
    fireEvent.click(bag);
    expect(screen.getByRole("dialog")).toBeInTheDocument();
    await userEvent.keyboard("{Escape}");
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(bag).toHaveFocus();
  });

  it("points the empty state link at the store beans", async () => {
    render(wrap(<StoreHeader products={[gayo]} />));
    await userEvent.click(screen.getByRole("button", { name: /^Bag, / }));
    expect(screen.getByRole("link", { name: /Browse/ })).toHaveAttribute("href", "/#beans");
  });

  it("shows an empty state", async () => {
    render(wrap(<StoreHeader products={[gayo]} />));
    await userEvent.click(screen.getByRole("button", { name: /^Bag, / }));
    expect(screen.getByText("Your bag is empty.")).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: "Checkout" })).not.toBeInTheDocument();
  });

  it("changes quantity with the stepper and removes lines", async () => {
    localStorage.setItem(KEY, JSON.stringify([{ productId: "p1", size: 250, qty: 1 }]));
    render(wrap(<StoreHeader products={[gayo]} />));
    await userEvent.click(await screen.findByRole("button", { name: "Bag, 1 item" }));
    await userEvent.click(screen.getByRole("button", { name: "Increase quantity of Gayo 250 g" }));
    expect(screen.getByRole("button", { name: "Bag, 2 items" })).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Remove Gayo 250 g" }));
    expect(screen.getByText("Your bag is empty.")).toBeInTheDocument();
  });
});

describe("adding from the beans grid", () => {
  it("adds to the cart and confirms with a toast", async () => {
    render(
      wrap(
        <>
          <Probe />
          <BeanGrid products={[gayo]} />
        </>,
      ),
    );
    await userEvent.click(screen.getByRole("button", { name: "Add to bag" }));
    expect(screen.getByRole("status")).toHaveTextContent("Added Gayo, 250 g to your bag");
    expect(screen.getByTestId("count")).toHaveTextContent("1");
  });
});
