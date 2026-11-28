"use server";

import { revalidatePath } from "next/cache";
import { db } from "@/server/db";
import { resetDemoGuarded, type GuardedResetResult } from "@/server/services/demo";
import { requireSession } from "@/server/session";

export async function resetDemoAction(): Promise<GuardedResetResult> {
  await requireSession();
  const result = await resetDemoGuarded(db, new Date());
  if (result.ok) {
    revalidatePath("/");
    revalidatePath("/admin", "layout");
  }
  return result;
}
