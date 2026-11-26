import type { PrismaClient } from "@/generated/prisma/client";
import { createPrismaClient } from "./prisma-client";

// Cache the client on globalThis so dev hot reloads do not open new pools
const globalForDb = globalThis as unknown as { db?: PrismaClient };

export const db = globalForDb.db ?? createPrismaClient(process.env.DATABASE_URL ?? "");

if (process.env.NODE_ENV !== "production") globalForDb.db = db;
