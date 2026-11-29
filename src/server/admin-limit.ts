import { headers } from "next/headers";
import { clientIp } from "@/lib/client-ip";
import { hashIp } from "@/lib/keys";
import { db } from "./db";
import { hitRateLimit } from "./services/rate-limit";

const WRITE_LIMIT = 30;
const WRITE_WINDOW_MS = 10 * 60_000;
export const WRITE_LIMITED_MESSAGE = "Too many changes from this connection. Try again in a few minutes.";

// Shared per-IP budget for admin writes, so the public demo cannot be spammed
export async function adminWriteLimited(): Promise<{ ok: false; message: string } | null> {
  const key = `admin-write:${hashIp(clientIp(await headers()))}`;
  const hit = await hitRateLimit(db, key, WRITE_LIMIT, WRITE_WINDOW_MS, new Date());
  return hit.ok ? null : { ok: false, message: WRITE_LIMITED_MESSAGE };
}
