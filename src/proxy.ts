import { NextResponse, type NextRequest } from "next/server";
import { verifySessionToken } from "@/lib/session";
import { sessionCookieName } from "@/lib/session-cookie";

// Navigation gate only; admin pages and server actions still call requireSession
export async function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  if (pathname === "/admin/login") return NextResponse.next();

  const token = request.cookies.get(sessionCookieName())?.value;
  if (token && (await verifySessionToken(token))) return NextResponse.next();

  const login = new URL("/admin/login", request.url);
  login.searchParams.set("next", pathname + search);
  return NextResponse.redirect(login);
}

export const config = { matcher: "/admin/:path*" };
