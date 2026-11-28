import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { createSessionToken, verifySessionToken } from "@/lib/session";
import { sessionCookieName, sessionCookieOptions } from "@/lib/session-cookie";

export async function setSessionCookie(userId: string): Promise<void> {
  const token = await createSessionToken(userId, new Date());
  (await cookies()).set(sessionCookieName(), token, sessionCookieOptions());
}

// Expire with the same attributes, since browsers reject a __Host- cookie change without Secure
export async function clearSessionCookie(): Promise<void> {
  (await cookies()).set(sessionCookieName(), "", { ...sessionCookieOptions(), maxAge: 0 });
}

export async function getSession(): Promise<{ userId: string } | null> {
  const token = (await cookies()).get(sessionCookieName())?.value;
  return token ? verifySessionToken(token) : null;
}

// Defence in depth: every admin server action and page calls this, not just the proxy
export async function requireSession(): Promise<{ userId: string }> {
  const session = await getSession();
  if (!session) redirect("/admin/login");
  return session;
}
