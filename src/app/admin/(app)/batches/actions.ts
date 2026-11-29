"use server";

import { revalidatePath } from "next/cache";
import { adminWriteLimited } from "@/server/admin-limit";
import { db } from "@/server/db";
import { logBatch, type BatchFormInput, type LogBatchResult } from "@/server/services/batches";
import { requireSession } from "@/server/session";

const FIELDS = ["productId", "greenKg", "roastedKg", "firstCrack", "drop", "dropTemp", "agtron", "notes"] as const;

export async function logBatchAction(values: Record<string, string>): Promise<LogBatchResult> {
  await requireSession();
  const limited = await adminWriteLimited();
  if (limited) return limited;
  // Take only known string fields so unexpected client input never reaches the service
  const input = Object.fromEntries(FIELDS.map((k) => [k, typeof values?.[k] === "string" ? values[k] : ""])) as BatchFormInput;
  const result = await logBatch(db, input, new Date());
  if (result.ok) revalidatePath("/admin", "layout");
  return result;
}
