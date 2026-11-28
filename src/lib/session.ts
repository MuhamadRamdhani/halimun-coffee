import { jwtVerify, SignJWT } from "jose";

export const SESSION_COOKIE = "halimun_session";
export const SESSION_MAX_AGE_SEC = 8 * 3600;

// Fail closed when the secret is missing or weak, instead of signing with a guessable key
function secretKey(): Uint8Array {
  const secret = process.env.SESSION_SECRET;
  if (!secret || secret.length < 32) {
    throw new Error("SESSION_SECRET must be set and at least 32 characters");
  }
  return new TextEncoder().encode(secret);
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
