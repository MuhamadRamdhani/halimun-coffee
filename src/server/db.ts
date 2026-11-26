import type { PrismaClient } from "@/generated/prisma/client";
import { createPrismaClient } from "./prisma-client";

// Cache the client on globalThis so dev hot reloads do not open new pools
const globalForDb = globalThis as unknown as { db?: PrismaClient };

function create(): PrismaClient {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL is not set");
  return createPrismaClient(url);
}

export const db = globalForDb.db ?? create();

if (process.env.NODE_ENV !== "production") globalForDb.db = db;
