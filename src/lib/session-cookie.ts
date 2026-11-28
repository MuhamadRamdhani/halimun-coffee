import { SESSION_MAX_AGE_SEC } from "@/lib/session";

const isProduction = () => process.env.NODE_ENV === "production";

// The __Host- prefix makes browsers require Secure, Path=/ and no Domain
export function sessionCookieName(production: boolean = isProduction()): string {
  return production ? "__Host-halimun_session" : "halimun_session";
}

export function sessionCookieOptions(production: boolean = isProduction()) {
  return {
    httpOnly: true,
    sameSite: "lax" as const,
    path: "/",
    secure: production,
    maxAge: SESSION_MAX_AGE_SEC,
  };
}
