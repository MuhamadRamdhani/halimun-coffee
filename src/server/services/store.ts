import { cache } from "react";
import type { PrismaClient } from "@/generated/prisma/client";
import { currentRoastDate, isMondayWib, roastDayNumber } from "@/lib/time";

export type StoreProduct = {
  id: string;
  slug: string;
  sortOrder: number;
  name: string;
  region: string;
  coord: string;
  altitudeM: number;
  process: string;
  varietal: string;
  roastLevel: number;
  roastLabel: string;
  notes: string;
  price250Cents: number;
  price1000Cents: number;
};

// Cached per request so the layout and the page share one query
export const getActiveProducts = cache(async (db: PrismaClient): Promise<StoreProduct[]> => {
  const rows = await db.product.findMany({ where: { active: true }, orderBy: { sortOrder: "asc" } });
  return rows.map((p) => ({
    id: p.id,
    slug: p.slug,
    sortOrder: p.sortOrder,
    name: p.name,
    region: p.region,
    coord: p.coord,
    altitudeM: p.altitudeM,
    process: p.process,
    varietal: p.varietal,
    roastLevel: p.roastLevel,
    roastLabel: p.roastLabel,
    notes: p.notes,
    price250Cents: p.price250Cents,
    price1000Cents: p.price1000Cents,
  }));
});

export async function getStoreData(db: PrismaClient, now: Date) {
  const products = await getActiveProducts(db);
  const roastDate = currentRoastDate(now);
  return {
    products,
    roastDate,
    roastDayNumber: roastDayNumber(roastDate),
    isRoastDay: isMondayWib(now),
  };
}
