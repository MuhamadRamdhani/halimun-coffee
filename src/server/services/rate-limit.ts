import type { Prisma, PrismaClient } from "@/generated/prisma/client";

type Db = PrismaClient | Prisma.TransactionClient;

async function hit(tx: Prisma.TransactionClient, key: string, limit: number, windowMs: number, now: Date) {
  // Serialise concurrent callers of the same key so the count cannot be raced past the limit
  await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${key}))`;

  const windowStart = new Date(now.getTime() - windowMs);
  await tx.rateLimitHit.deleteMany({ where: { key, createdAt: { lte: windowStart } } });

  const inWindow = await tx.rateLimitHit.findMany({
    where: { key, createdAt: { gt: windowStart } },
    orderBy: { createdAt: "asc" },
    select: { createdAt: true },
  });

  if (inWindow.length >= limit) {
    const oldest = inWindow[0].createdAt.getTime();
    return { ok: false, retryAfterSec: Math.max(1, Math.ceil((oldest + windowMs - now.getTime()) / 1000)) };
  }
  await tx.rateLimitHit.create({ data: { key, createdAt: now } });
  return { ok: true, retryAfterSec: 0 };
}

// Records a hit only when under the limit; pass a transaction client to roll the hit back with the caller
export async function hitRateLimit(
  db: Db,
  key: string,
  limit: number,
  windowMs: number,
  now: Date,
): Promise<{ ok: boolean; retryAfterSec: number }> {
  if ("$transaction" in db) return db.$transaction((tx) => hit(tx, key, limit, windowMs, now));
  return hit(db, key, limit, windowMs, now);
}
