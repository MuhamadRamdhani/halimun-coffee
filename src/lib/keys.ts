import { createHmac } from "node:crypto";

export type KeyPurpose = "session" | "ratelimit";

// Fail closed when the secret is missing or weak, instead of using a guessable key
function secret(): string {
  const s = process.env.SESSION_SECRET;
  if (!s || s.length < 32) throw new Error("SESSION_SECRET must be set and at least 32 characters");
  return s;
}

// One key per purpose so a leak or misuse of one never touches the other
export function deriveKey(purpose: KeyPurpose): Buffer {
  return createHmac("sha256", secret()).update(purpose).digest();
}

// Keyed hash of an IP so raw addresses are never stored
export function hashIp(ip: string): string {
  return createHmac("sha256", deriveKey("ratelimit")).update(ip).digest("hex").slice(0, 32);
}
