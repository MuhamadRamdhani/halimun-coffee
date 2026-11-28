import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { BeanCard } from "@/components/store/BeanCard";
import { BeansSection } from "@/components/store/BeansSection";
import { CartProvider } from "@/components/store/CartProvider";
import { ToastProvider } from "@/components/ui/Toast";
import type { StoreProduct } from "@/server/services/store";

const gayo: StoreProduct = {
  id: "p1",
  slug: "gayo",
  sortOrder: 1,
  name: "Gayo",
  region: "Aceh, Sumatra",
  coord: "4°38′N",
  altitudeM: 1500,
  process: "Washed",
  varietal: "Ateng, Tim Tim",
  roastLevel: 2,
  roastLabel: "Light-medium",
  notes: "Jasmine, lemongrass, wild honey",
  price250Cents: 1900,
  price1000Cents: 6400,
};

describe("BeanCard", () => {
  it("toggles size and price", () => {
    render(<BeanCard product={gayo} onAdd={() => {}} />);
    expect(screen.getByText("$19")).toBeInTheDocument();
    expect(screen.getByText("/ 250 g")).toBeInTheDocument();
    fireEvent.click(screen.getByLabelText("1 kg"));
    expect(screen.getByText("$64")).toBeInTheDocument();
    expect(screen.getByText("/ 1 kg")).toBeInTheDocument();
  });

  it("adds the chosen size", async () => {
    const onAdd = vi.fn();
    render(<BeanCard product={gayo} onAdd={onAdd} />);
    fireEvent.click(screen.getByLabelText("1 kg"));
    await userEvent.click(screen.getByRole("button", { name: "Add to bag" }));
    expect(onAdd).toHaveBeenCalledWith("p1", 1000);
  });

  it("exposes a labelled, keyboard reachable size group", async () => {
    render(<BeanCard product={gayo} onAdd={() => {}} />);
    expect(screen.getByRole("group", { name: "Bag size for Gayo" })).toBeInTheDocument();
    await userEvent.tab();
    expect(screen.getByLabelText("250 g")).toHaveFocus();
  });

  it("shows spec rows and a five-segment roast meter", () => {
    const { container } = render(<BeanCard product={gayo} onAdd={() => {}} />);
    expect(screen.getByText("Washed")).toBeInTheDocument();
    expect(screen.getByText("Light-medium")).toBeInTheDocument();
    expect(container.querySelectorAll("[data-meter] i")).toHaveLength(5);
    expect(container.querySelectorAll("[data-meter] i[data-on='true']")).toHaveLength(2);
  });
});

describe("BeansSection", () => {
  it("writes the heading from the roast date and product count", () => {
    render(
      <ToastProvider>
        <CartProvider>
        <BeansSection products={[gayo, { ...gayo, id: "p2", name: "B" }, { ...gayo, id: "p3", name: "C" }]} roastDate="2026-12-07" roastDayNumber={48} />
        </CartProvider>
      </ToastProvider>,
    );
    expect(screen.getByRole("heading", { name: "Three origins, roasted Monday 7 December." })).toBeInTheDocument();
    expect(screen.getByText("This week's roast · Roast day No. 48")).toBeInTheDocument();
  });

  it("confirms with a toast when adding", async () => {
    render(
      <ToastProvider>
        <CartProvider>
        <BeansSection products={[gayo]} roastDate="2026-12-07" roastDayNumber={48} />
        </CartProvider>
      </ToastProvider>,
    );
    await userEvent.click(screen.getByRole("button", { name: "Add to bag" }));
    expect(screen.getByRole("status")).toHaveTextContent("Added Gayo, 250 g to your bag");
  });
});
