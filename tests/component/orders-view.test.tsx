import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { OrdersView } from "@/components/admin/OrdersView";
import { ToastProvider } from "@/components/ui/Toast";
import type { AdminOrderRow } from "@/server/services/orders";

const replace = vi.fn();
const refresh = vi.fn();
const move = vi.fn();
vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace, refresh }),
  usePathname: () => "/admin/orders",
}));
vi.mock("@/app/admin/(app)/orders/actions", () => ({ moveOrderAction: (...a: unknown[]) => move(...a) }));

const row = (number: number, status: AdminOrderRow["status"], extra: Partial<AdminOrderRow> = {}): AdminOrderRow => ({
  number,
  name: `Customer ${number}`,
  city: "Bandung",
  email: "c@example.com",
  address: "Jl. Dago 112",
  source: "seed",
  status,
  totalCents: 2300,
  subtotalCents: 1900,
  shippingCents: 400,
  createdAt: new Date("2026-11-30T10:00:00Z"),
  items: [{ name: "Gayo", size: 250, qty: 1, unitCents: 1900 }],
  ...extra,
});

const counts = { new: 2, roasting: 1, packed: 0, shipped: 1 };
const rows = [row(1062, "new"), row(1061, "new"), row(1050, "roasting"), row(1040, "shipped")];

function view(props: Partial<React.ComponentProps<typeof OrdersView>> = {}) {
  return render(
    <ToastProvider>
      <OrdersView rows={rows} counts={counts} status={null} q="" openNumber={null} openOrder={null} {...props} />
    </ToastProvider>,
  );
}

beforeEach(() => {
  replace.mockReset();
  refresh.mockReset();
  move.mockReset();
});

describe("OrdersView list", () => {
  it("shows chips with counts and a row per order", () => {
    view();
    expect(screen.getByRole("button", { name: /^All\s*4$/ })).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByRole("button", { name: /^New\s*2$/ })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /^Packed\s*0$/ })).toBeInTheDocument();
    expect(screen.getAllByRole("row")).toHaveLength(5);
  });

  it("puts the status filter in the URL", async () => {
    view();
    await userEvent.click(screen.getByRole("button", { name: /^New/ }));
    expect(replace).toHaveBeenCalledWith("/admin/orders?status=new", { scroll: false });
  });

  it("shows only the rows it is given and marks the active chip", () => {
    view({ rows: rows.slice(0, 2), status: "new" });
    expect(screen.getByRole("button", { name: /^New/ })).toHaveAttribute("aria-pressed", "true");
    expect(screen.getAllByRole("row")).toHaveLength(3);
  });

  it("shows an empty message", () => {
    view({ rows: [], q: "zzz" });
    expect(screen.getByText(/No orders match/)).toBeInTheDocument();
  });

  it("opening a row sets ?open and keeps the filters", async () => {
    view({ status: "new", q: "cust" });
    await userEvent.click(screen.getByRole("button", { name: "HLM-1061" }));
    expect(replace).toHaveBeenCalledWith("/admin/orders?status=new&q=cust&open=HLM-1061", { scroll: false });
  });

  it("debounces search into ?q", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    view({ status: "new" });
    const input = screen.getByRole("searchbox", { name: "Search orders" });
    await userEvent.type(input, "Bandung", { delay: null });
    expect(replace).not.toHaveBeenCalled();
    vi.advanceTimersByTime(400);
    expect(replace).toHaveBeenLastCalledWith("/admin/orders?status=new&q=Bandung", { scroll: false });
    vi.useRealTimers();
  });
});

describe("OrdersView search race", () => {
  it("keeps a chip click and the typed query when the debounce is pending", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    view({});
    await userEvent.type(screen.getByRole("searchbox", { name: "Search orders" }), "Band", { delay: null });
    await userEvent.click(screen.getByRole("button", { name: /^Packed/ }));
    expect(replace).toHaveBeenLastCalledWith("/admin/orders?status=packed&q=Band", { scroll: false });
    const calls = replace.mock.calls.length;
    vi.advanceTimersByTime(400);
    expect(replace).toHaveBeenCalledTimes(calls);
    vi.useRealTimers();
  });
});

describe("OrderDrawer", () => {
  it("opens with progress, details and the next step", () => {
    view({ openNumber: 1062, openOrder: rows[0] });
    const dialog = screen.getByRole("dialog", { name: "HLM-1062" });
    expect(within(dialog).getByRole("list", { name: "Progress" }).children).toHaveLength(4);
    expect(within(dialog).getByText("Customer 1062")).toBeInTheDocument();
    expect(within(dialog).getByText(/Payment is not part of this concept/)).toBeInTheDocument();
    expect(within(dialog).getByRole("button", { name: "Start roasting" })).toBeEnabled();
    expect(within(dialog).queryByRole("button", { name: /Move back/ })).toBeNull();
  });

  it("offers a back move, and a delivered pill once shipped", () => {
    view({ openNumber: 1050, openOrder: rows[2] });
    expect(screen.getByRole("button", { name: "Move back to New" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Mark as packed" })).toBeInTheDocument();
  });

  it("shows Delivered to courier for shipped orders", () => {
    view({ openNumber: 1040, openOrder: rows[3] });
    expect(screen.getByText("Delivered to courier")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Move back to Packed" })).toBeInTheDocument();
  });

  it("shows the not-exists message for an unknown order", () => {
    view({ openNumber: 9999, openOrder: null });
    expect(screen.getByRole("dialog", { name: "HLM-9999" })).toBeInTheDocument();
    expect(screen.getByText("This order no longer exists. Demo data may have been reset.")).toBeInTheDocument();
  });

  it("moves forward, toasts and refreshes", async () => {
    move.mockResolvedValue({ ok: true, status: "roasting" });
    view({ openNumber: 1062, openOrder: rows[0] });
    await userEvent.click(screen.getByRole("button", { name: "Start roasting" }));
    expect(move).toHaveBeenCalledWith(1062, "new", "roasting");
    await waitFor(() => expect(screen.getByRole("status")).toHaveTextContent("HLM-1062 moved to Roasting."));
    expect(refresh).toHaveBeenCalled();
  });

  it("shows a rejected move inline and refreshes", async () => {
    const message = "This order changed in another tab. Refresh to see its current status.";
    move.mockResolvedValue({ ok: false, message });
    view({ openNumber: 1062, openOrder: rows[0] });
    await userEvent.click(screen.getByRole("button", { name: "Start roasting" }));
    expect(await screen.findByRole("alert")).toHaveTextContent(message);
    expect(refresh).toHaveBeenCalled();
  });

  it("disables the buttons while a move is pending", async () => {
    let finish: (v: unknown) => void = () => {};
    move.mockReturnValue(new Promise((r) => (finish = r)));
    view({ openNumber: 1062, openOrder: rows[0] });
    await userEvent.click(screen.getByRole("button", { name: "Start roasting" }));
    expect(screen.getByRole("button", { name: "Start roasting" })).toBeDisabled();
    finish({ ok: true, status: "roasting" });
    await waitFor(() => expect(screen.getByRole("button", { name: "Start roasting" })).toBeEnabled());
  });

  it("closing removes ?open", async () => {
    view({ status: "new", openNumber: 1062, openOrder: rows[0] });
    await userEvent.click(screen.getByRole("button", { name: "Close" }));
    expect(replace).toHaveBeenCalledWith("/admin/orders?status=new", { scroll: false });
  });

  it("shows masked store contact details as given", () => {
    view({
      openNumber: 1070,
      openOrder: row(1070, "new", { source: "store", email: "a***@example.com", address: "Address hidden · Bandung" }),
    });
    expect(screen.getByText("Address hidden · Bandung")).toBeInTheDocument();
    expect(screen.getByText("a***@example.com")).toBeInTheDocument();
  });
});

describe("OrderDrawer failures", () => {
  it("toasts instead of throwing when the move rejects", async () => {
    move.mockRejectedValueOnce(new Error("boom"));
    view({ openNumber: 1062, openOrder: rows[0] });
    await userEvent.click(screen.getByRole("button", { name: "Start roasting" }));
    await waitFor(() => expect(screen.getByRole("status")).toHaveTextContent("Something went wrong. Please try again."));
  });
});
