export type BagSize = 250 | 1000;
export type PricedItem = { size: BagSize; qty: number; unitCents: number };

export const SHIPPING_CENTS = 400;

export function bagKg(size: BagSize): number {
  return size / 1000;
}

// Shipping is flat under two bags and free from two bags up
export function orderTotals(items: PricedItem[]) {
  const subtotal = items.reduce((sum, i) => sum + i.unitCents * i.qty, 0);
  const bags = items.reduce((sum, i) => sum + i.qty, 0);
  const shipping = bags > 0 && bags < 2 ? SHIPPING_CENTS : 0;
  return { subtotal, shipping, total: subtotal + shipping, bags };
}
