"use server";

import { revalidatePath } from "next/cache";
import { ORDER_STATUSES, type OrderStatus } from "@/lib/status";
import { adminWriteLimited } from "@/server/admin-limit";
import { db } from "@/server/db";
import { moveOrder, type MoveResult } from "@/server/services/orders";
import { requireSession } from "@/server/session";

const isStatus = (v: unknown): v is OrderStatus => typeof v === "string" && (ORDER_STATUSES as readonly string[]).includes(v);

export async function moveOrderAction(number: number, from: string, to: string): Promise<MoveResult> {
  await requireSession();
  const limited = await adminWriteLimited();
  if (limited) return limited;
  if (!Number.isSafeInteger(number) || number < 1 || !isStatus(from) || !isStatus(to)) {
    return { ok: false, message: "That status change is not valid." };
  }
  const result = await moveOrder(db, number, from, to);
  if (result.ok) {
    // The layout holds the sidebar badge, so refresh it along with the overview and list
    revalidatePath("/admin", "layout");
    revalidatePath("/admin/orders");
  }
  return result;
}
