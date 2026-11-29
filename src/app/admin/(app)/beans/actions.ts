"use server";

import { revalidatePath } from "next/cache";
import { adminWriteLimited } from "@/server/admin-limit";
import { db } from "@/server/db";
import { saveProduct, type ProductFormInput, type SaveProductResult } from "@/server/services/products";
import { requireSession } from "@/server/session";

const str = (v: unknown) => (typeof v === "string" ? v : "");

export async function saveProductAction(slug: string, values: Record<string, unknown>): Promise<SaveProductResult> {
  await requireSession();
  const limited = await adminWriteLimited();
  if (limited) return limited;
  // Take only known fields with the right types, so unexpected client input never reaches the service
  const input: ProductFormInput = {
    price250: str(values?.price250),
    price1000: str(values?.price1000),
    notes: str(values?.notes),
    shelfKg: str(values?.shelfKg),
    active: values?.active === true,
  };
  const result = await saveProduct(db, str(slug), input);
  if (result.ok) {
    // The store reads these products, so refresh it along with the admin pages
    revalidatePath("/");
    revalidatePath("/admin/beans");
    revalidatePath("/admin", "layout");
  }
  return result;
}
