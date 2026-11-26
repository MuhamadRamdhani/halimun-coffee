export const ORDER_STATUSES = ["new", "roasting", "packed", "shipped"] as const;
export type OrderStatus = (typeof ORDER_STATUSES)[number];

export const STATUS_LABEL: Record<OrderStatus, string> = {
  new: "New",
  roasting: "Roasting",
  packed: "Packed",
  shipped: "Shipped",
};

export function nextStatus(s: OrderStatus): OrderStatus | null {
  return ORDER_STATUSES[ORDER_STATUSES.indexOf(s) + 1] ?? null;
}

export function prevStatus(s: OrderStatus): OrderStatus | null {
  return ORDER_STATUSES[ORDER_STATUSES.indexOf(s) - 1] ?? null;
}

export function isOneStep(from: OrderStatus, to: OrderStatus): boolean {
  return nextStatus(from) === to || prevStatus(from) === to;
}
