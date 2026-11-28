import { jwtVerify, SignJWT } from "jose";
import { deriveKey } from "@/lib/keys";

export const SESSION_MAX_AGE_SEC = 8 * 3600;

// Signing key is derived from SESSION_SECRET, never the raw secret
function secretKey(): Uint8Array {
  return new Uint8Array(deriveKey("session"));
}

export async function createSessionToken(userId: string, now: Date): Promise<string> {
  const iat = Math.floor(now.getTime() / 1000);
  return new SignJWT({})
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(userId)
    .setIssuedAt(iat)
    .setExpirationTime(iat + SESSION_MAX_AGE_SEC)
    .sign(secretKey());
}

export async function verifySessionToken(token: string, now: Date = new Date()): Promise<{ userId: string } | null> {
  const key = secretKey();
  try {
    const { payload } = await jwtVerify(token, key, { algorithms: ["HS256"], currentDate: now });
    return typeof payload.sub === "string" && payload.sub ? { userId: payload.sub } : null;
  } catch {
    return null;
  }
}
