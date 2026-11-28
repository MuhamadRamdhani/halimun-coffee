"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { clientIp } from "@/lib/client-ip";
import { hashIp } from "@/lib/keys";
import { safeNext } from "@/lib/safe-next";
import { loginSchema } from "@/lib/validation";
import { db } from "@/server/db";
import { getDemoUserId, verifyCredentials } from "@/server/services/auth";
import { hitRateLimit } from "@/server/services/rate-limit";
import { clearSessionCookie, setSessionCookie } from "@/server/session";

export type LoginState = { error?: string };

const LOGIN_ERROR = "That email and password do not match the demo account. Use the button above instead.";
const LIMITED_ERROR = "Too many attempts. Try again in a minute.";
const LOGIN_LIMIT = 10;
const LOGIN_WINDOW_MS = 60_000;

const text = (fd: FormData, key: string) => {
  const v = fd.get(key);
  return typeof v === "string" ? v : "";
};

// The demo owner account is public by design, so this button needs no password
export async function signInDemo(formData: FormData): Promise<void> {
  await setSessionCookie(await getDemoUserId(db));
  redirect(safeNext(text(formData, "next")));
}

export async function signInWithPassword(_prev: LoginState, formData: FormData): Promise<LoginState> {
  // Limit per IP before any bcrypt work, so guessing stays cheap to stop
  const key = `login:${hashIp(clientIp(await headers()))}`;
  const limit = await hitRateLimit(db, key, LOGIN_LIMIT, LOGIN_WINDOW_MS, new Date());
  if (!limit.ok) return { error: LIMITED_ERROR };

  const parsed = loginSchema.safeParse({ email: text(formData, "email").trim(), password: text(formData, "password") });
  const userId = parsed.success ? await verifyCredentials(db, parsed.data.email, parsed.data.password) : null;
  if (!userId) return { error: LOGIN_ERROR };
  await setSessionCookie(userId);
  redirect(safeNext(text(formData, "next")));
}

export async function signOut(): Promise<void> {
  await clearSessionCookie();
  redirect("/admin/login");
}
