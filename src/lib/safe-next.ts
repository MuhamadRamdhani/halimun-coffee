const FALLBACK = "/admin";

// Accept only same-site admin paths so the login redirect cannot be used to leave the site
export function safeNext(raw: string | null | undefined): string {
  if (!raw) return FALLBACK;
  if (raw !== "/admin" && !raw.startsWith("/admin/") && !raw.startsWith("/admin?")) return FALLBACK;
  if (raw.startsWith("//") || raw.includes("\\") || raw.includes("://")) return FALLBACK;
  if (/[\u0000-\u001f\u007f]/.test(raw)) return FALLBACK;
  const path = raw.split(/[?#]/)[0];
  if (path.split("/").includes("..")) return FALLBACK;
  // Sending a signed-in user back to the login page would loop
  if (path === "/admin/login" || path === "/admin/login/") return FALLBACK;
  return raw;
}
