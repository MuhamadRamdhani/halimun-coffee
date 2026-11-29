import { createHash, timingSafeEqual } from "node:crypto";
import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import { db } from "@/server/db";
import { resetDemo } from "@/server/services/demo";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

// Hash both sides so the compare is constant time and length-independent
const digest = (s: string) => createHash("sha256").update(s).digest();

// Vercel cron sends the secret as a bearer token; without a configured secret the route stays closed
export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret) return NextResponse.json({ ok: false }, { status: 500 });

  const header = request.headers.get("authorization") ?? "";
  if (!timingSafeEqual(digest(header), digest(`Bearer ${secret}`))) {
    return NextResponse.json({ ok: false }, { status: 401 });
  }

  await resetDemo(db, new Date());
  revalidatePath("/");
  revalidatePath("/admin", "layout");
  return NextResponse.json({ ok: true });
}
