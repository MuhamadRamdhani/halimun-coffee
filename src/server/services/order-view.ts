import type { PrismaClient } from "@/generated/prisma/client";
import type { OrderStatus } from "@/lib/status";

export type OrderView = {
  number: number;
  status: OrderStatus;
  createdAt: Date;
  items: { name: string; size: number; qty: number; unitCents: number }[];
  subtotalCents: number;
  shippingCents: number;
  totalCents: number;
};

const TOKEN_PATTERN = /^[A-Za-z0-9_-]{16,64}$/;

// The token is the only credential, so the view leaves out email and address
export async function getOrderByToken(db: PrismaClient, token: string): Promise<OrderView | null> {
  if (!TOKEN_PATTERN.test(token)) return null;
  const order = await db.order.findUnique({
    where: { token },
    select: {
      number: true,
      status: true,
      createdAt: true,
      subtotalCents: true,
      shippingCents: true,
      totalCents: true,
      items: {
        select: { size: true, qty: true, unitCents: true, product: { select: { name: true } } },
        orderBy: { id: "asc" },
      },
    },
  });
  if (!order) return null;
  return {
    number: order.number,
    status: order.status,
    createdAt: order.createdAt,
    subtotalCents: order.subtotalCents,
    shippingCents: order.shippingCents,
    totalCents: order.totalCents,
    items: order.items.map((i) => ({ name: i.product.name, size: i.size, qty: i.qty, unitCents: i.unitCents })),
  };
}
