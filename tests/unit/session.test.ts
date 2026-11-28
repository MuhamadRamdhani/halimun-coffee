// @vitest-environment node
import { beforeAll, describe, expect, it } from "vitest";
import { deriveKey, hashIp } from "@/lib/keys";
import { createSessionToken, SESSION_MAX_AGE_SEC, verifySessionToken } from "@/lib/session";
import { sessionCookieName, sessionCookieOptions } from "@/lib/session-cookie";
import { safeNext } from "@/lib/safe-next";

const NOW = new Date("2026-12-01T03:00:00Z");
const hours = (n: number) => new Date(NOW.getTime() + n * 3_600_000);

beforeAll(() => {
  process.env.SESSION_SECRET = "unit-test-secret-that-is-long-enough-0123456789";
});

describe("session tokens", () => {
  it("round-trips the user id", async () => {
    const token = await createSessionToken("user-1", NOW);
    expect(await verifySessionToken(token, hours(1))).toEqual({ userId: "user-1" });
  });

  it("rejects a tampered token", async () => {
    const token = await createSessionToken("user-1", NOW);
    const [h, p, s] = token.split(".");
    const forged = Buffer.from(JSON.stringify({ sub: "user-2", iat: 1, exp: 9999999999 })).toString("base64url");
    expect(await verifySessionToken(`${h}.${forged}.${s}`, hours(1))).toBeNull();
    expect(await verifySessionToken(`${h}.${p}.${s.slice(0, -2)}xx`, hours(1))).toBeNull();
    expect(await verifySessionToken("garbage", hours(1))).toBeNull();
    expect(await verifySessionToken("", hours(1))).toBeNull();
  });

  it("expires after 8 hours", async () => {
    const token = await createSessionToken("user-1", NOW);
    expect(await verifySessionToken(token, hours(7.9))).not.toBeNull();
    expect(await verifySessionToken(token, hours(9))).toBeNull();
    expect(SESSION_MAX_AGE_SEC).toBe(8 * 3600);
  });

  it("rejects a token signed with another secret", async () => {
    const token = await createSessionToken("user-1", NOW);
    process.env.SESSION_SECRET = "another-secret-that-is-also-long-enough-987654";
    expect(await verifySessionToken(token, hours(1))).toBeNull();
    process.env.SESSION_SECRET = "unit-test-secret-that-is-long-enough-0123456789";
  });

  it("refuses to run without a strong secret", async () => {
    process.env.SESSION_SECRET = "short";
    await expect(createSessionToken("u", NOW)).rejects.toThrow("SESSION_SECRET");
    delete process.env.SESSION_SECRET;
    await expect(createSessionToken("u", NOW)).rejects.toThrow("SESSION_SECRET");
    process.env.SESSION_SECRET = "unit-test-secret-that-is-long-enough-0123456789";
  });

  it("names the cookie by environment", () => {
    expect(sessionCookieName(false)).toBe("halimun_session");
    expect(sessionCookieName(true)).toBe("__Host-halimun_session");
  });

  it("sets host-only secure options in production", () => {
    const prod = sessionCookieOptions(true);
    expect(prod).toMatchObject({ httpOnly: true, secure: true, path: "/", sameSite: "lax", maxAge: SESSION_MAX_AGE_SEC });
    expect(prod).not.toHaveProperty("domain");
    expect(sessionCookieOptions(false).secure).toBe(false);
  });
});

describe("derived keys", () => {
  it("separates the session and rate limit keys", () => {
    const a = deriveKey("session");
    const b = deriveKey("ratelimit");
    expect(a.equals(b)).toBe(false);
    expect(a.equals(deriveKey("session"))).toBe(true);
    expect(a.equals(Buffer.from(process.env.SESSION_SECRET!))).toBe(false);
  });

  it("hashes an ip to a stable 32 char key", () => {
    expect(hashIp("1.2.3.4")).toMatch(/^[0-9a-f]{32}$/);
    expect(hashIp("1.2.3.4")).toBe(hashIp("1.2.3.4"));
    expect(hashIp("1.2.3.4")).not.toBe(hashIp("1.2.3.5"));
  });

  it("refuses a weak secret", () => {
    const keep = process.env.SESSION_SECRET;
    process.env.SESSION_SECRET = "short";
    expect(() => deriveKey("ratelimit")).toThrow("SESSION_SECRET");
    process.env.SESSION_SECRET = keep;
  });
});

describe("safeNext", () => {
  it("keeps same-site admin paths", () => {
    expect(safeNext("/admin/orders?open=HLM-1063")).toBe("/admin/orders?open=HLM-1063");
    expect(safeNext("/admin")).toBe("/admin");
  });

  it.each([
    "https://evil.com",
    "//evil.com",
    "/admin\\..",
    "/\\evil.com",
    "/admin/../../x://y",
    "/adminx",
    "/other",
    "javascript:alert(1)",
    "",
    "evil.com",
  ])("falls back for %s", (raw) => {
    expect(safeNext(raw)).toBe("/admin");
  });

  it.each(["/admin/login", "/admin/login?next=/admin/orders", "/admin/login/", "/admin/login#x"])(
    "never loops back to login for %s",
    (raw) => {
      expect(safeNext(raw)).toBe("/admin");
    },
  );

  it("keeps paths that only start like login", () => {
    expect(safeNext("/admin/loginx")).toBe("/admin/loginx");
  });

  it("falls back for missing values", () => {
    expect(safeNext(null)).toBe("/admin");
    expect(safeNext(undefined)).toBe("/admin");
  });
});

describe("order deep link", () => {
  it("survives the login redirect with an unencoded next", () => {
    const next = new URL("http://x/admin/login?next=/admin/orders?open=HLM-1063").searchParams.get("next");
    expect(safeNext(next)).toBe("/admin/orders?open=HLM-1063");
  });
});
