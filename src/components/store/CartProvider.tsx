"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import type { BagSize } from "@/lib/pricing";

export type CartLine = { productId: string; size: BagSize; qty: number };

type Cart = {
  lines: CartLine[];
  count: number;
  // False until the stored cart has been read after mount
  ready: boolean;
  add: (productId: string, size: BagSize) => void;
  setQty: (productId: string, size: BagSize, qty: number) => void;
  remove: (productId: string, size: BagSize) => void;
  clear: () => void;
};

const STORAGE_KEY = "halimun-cart-v1";
const MAX_QTY = 10;

const clampQty = (n: number) => Math.min(MAX_QTY, Math.max(1, Math.floor(n)));

// Keep only well-formed lines and merge duplicates of the same product and size
function sanitize(raw: unknown): CartLine[] {
  if (!Array.isArray(raw)) return [];
  const out: CartLine[] = [];
  for (const item of raw) {
    if (!item || typeof item !== "object") continue;
    const { productId, size, qty } = item as Record<string, unknown>;
    if (typeof productId !== "string" || !productId) continue;
    if (size !== 250 && size !== 1000) continue;
    if (typeof qty !== "number" || !Number.isFinite(qty) || qty < 1) continue;
    const existing = out.find((l) => l.productId === productId && l.size === size);
    if (existing) existing.qty = clampQty(existing.qty + qty);
    else out.push({ productId, size, qty: clampQty(qty) });
  }
  return out;
}

function load(): CartLine[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    return raw ? sanitize(JSON.parse(raw)) : [];
  } catch {
    return [];
  }
}

function save(lines: CartLine[]) {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(lines));
  } catch {
    // Storage can be blocked or full; the cart still works in memory
  }
}

const CartContext = createContext<Cart | null>(null);

export function CartProvider({ children }: { children: ReactNode }) {
  const [lines, setLines] = useState<CartLine[]>([]);
  const [hydrated, setHydrated] = useState(false);

  // Read storage after mount so server and first client render both start empty
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setLines(load());
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (hydrated) save(lines);
  }, [lines, hydrated]);

  const add = useCallback((productId: string, size: BagSize) => {
    setLines((prev) => {
      const found = prev.find((l) => l.productId === productId && l.size === size);
      if (!found) return [...prev, { productId, size, qty: 1 }];
      return prev.map((l) => (l === found ? { ...l, qty: clampQty(l.qty + 1) } : l));
    });
  }, []);

  const setQty = useCallback((productId: string, size: BagSize, qty: number) => {
    setLines((prev) =>
      prev.map((l) => (l.productId === productId && l.size === size ? { ...l, qty: clampQty(qty) } : l)),
    );
  }, []);

  const remove = useCallback((productId: string, size: BagSize) => {
    setLines((prev) => prev.filter((l) => !(l.productId === productId && l.size === size)));
  }, []);

  const clear = useCallback(() => setLines([]), []);

  const value = useMemo<Cart>(
    () => ({ lines, count: lines.reduce((n, l) => n + l.qty, 0), ready: hydrated, add, setQty, remove, clear }),
    [lines, hydrated, add, setQty, remove, clear],
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart(): Cart {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error("useCart must be used inside CartProvider");
  return ctx;
}
