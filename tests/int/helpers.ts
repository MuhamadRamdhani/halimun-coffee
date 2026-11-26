import { createPrismaClient } from "@/server/prisma-client";

const url = process.env.TEST_DATABASE_URL ?? "";

// Refuse to run against anything but the dedicated test schema
if (!/[?&]schema=test(&|$)/.test(url)) {
  throw new Error("TEST_DATABASE_URL must target the test schema (schema=test)");
}

export const testDb = createPrismaClient(url);

// Truncate every table in the test schema only, never public
export async function resetTestDb(): Promise<void> {
  const tables = [
    "OrderItem", "Order", "RoastBatch", "RoastDay", "Product", "User", "RateLimitHit", "DemoMeta",
  ];
  const list = tables.map((t) => `"test"."${t}"`).join(", ");
  await testDb.$executeRawUnsafe(`TRUNCATE TABLE ${list} RESTART IDENTITY CASCADE`);
}
