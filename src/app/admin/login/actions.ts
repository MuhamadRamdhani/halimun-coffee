"use server";

import { redirect } from "next/navigation";
import { safeNext } from "@/lib/safe-next";
import { loginSchema } from "@/lib/validation";
import { db } from "@/server/db";
import { getDemoUserId, verifyCredentials } from "@/server/services/auth";
import { clearSessionCookie, setSessionCookie } from "@/server/session";

export type LoginState = { error?: string };

const LOGIN_ERROR = "That email and password do not match the demo account. Use the button above instead.";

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
