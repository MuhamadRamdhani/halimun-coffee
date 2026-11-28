import { beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { resetDemo } from "@/server/services/demo";
import { resetTestDb, testDb } from "./helpers";

const state = vi.hoisted(() => ({ ip: "7.7.7.7", cookieSet: 0 }));

vi.mock("next/headers", () => ({
  headers: async () => new Headers({ "x-real-ip": state.ip }),
  cookies: async () => ({ set: () => { state.cookieSet += 1; }, get: () => undefined, delete: () => undefined }),
}));
vi.mock("next/navigation", () => ({
  redirect: (to: string) => {
    throw new Error(`REDIRECT:${to}`);
  },
}));
vi.mock("@/server/db", () => ({ db: testDb }));

const form = (email: string, password: string) => {
  const fd = new FormData();
  fd.set("email", email);
  fd.set("password", password);
  return fd;
};

beforeAll(() => {
  process.env.SESSION_SECRET = "int-test-secret-that-is-long-enough-0123456789";
});

describe("login rate limit", () => {
  beforeEach(async () => {
    await resetTestDb();
    await resetDemo(testDb, new Date("2026-12-01T03:00:00Z"));
    state.cookieSet = 0;
  });

  it("limits password attempts per ip but not the demo button", async () => {
    const { signInDemo, signInWithPassword } = await import("@/app/admin/login/actions");
    for (let i = 0; i < 10; i++) {
      const r = await signInWithPassword({}, form("owner@halimun.demo", ""));
      expect(r.error).toMatch(/do not match/);
    }
    const blocked = await signInWithPassword({}, form("owner@halimun.demo", "roastday47"));
    expect(blocked.error).toBe("Too many attempts. Try again in a minute.");
    expect(state.cookieSet).toBe(0);

    await expect(signInDemo(new FormData())).rejects.toThrow("REDIRECT:/admin");
    expect(state.cookieSet).toBe(1);
  });

  it("counts each ip separately and stores only a hash", async () => {
    const { signInWithPassword } = await import("@/app/admin/login/actions");
    for (let i = 0; i < 10; i++) await signInWithPassword({}, form("a@b.co", ""));
    state.ip = "8.8.8.8";
    const other = await signInWithPassword({}, form("a@b.co", ""));
    expect(other.error).toMatch(/do not match/);
    state.ip = "7.7.7.7";

    const keys = (await testDb.rateLimitHit.findMany()).map((h) => h.key);
    expect(keys.every((k) => /^login:[0-9a-f]{32}$/.test(k))).toBe(true);
    expect(keys.join()).not.toContain("7.7.7.7");
  });
});
