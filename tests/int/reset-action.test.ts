import { beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { createSessionToken } from "@/lib/session";
import { resetDemo } from "@/server/services/demo";
import { resetTestDb, testDb } from "./helpers";

const state = vi.hoisted(() => ({ token: undefined as string | undefined, revalidated: [] as unknown[][] }));

vi.mock("next/headers", () => ({
  cookies: async () => ({ get: (n: string) => (state.token ? { name: n, value: state.token } : undefined) }),
}));
vi.mock("next/navigation", () => ({
  redirect: (to: string) => {
    throw new Error(`REDIRECT:${to}`);
  },
}));
vi.mock("next/cache", () => ({ revalidatePath: (...a: unknown[]) => state.revalidated.push(a) }));
vi.mock("@/server/db", () => ({ db: testDb }));

beforeAll(() => {
  process.env.SESSION_SECRET = "int-test-secret-that-is-long-enough-0123456789";
});

beforeEach(async () => {
  await resetTestDb();
  await resetDemo(testDb, new Date(Date.now() - 3_600_000));
  await testDb.order.deleteMany();
  state.token = undefined;
  state.revalidated = [];
});

describe("resetDemoAction", () => {
  it("requires a session and resets nothing without one", async () => {
    const { resetDemoAction } = await import("@/app/admin/(app)/reset-action");
    await expect(resetDemoAction()).rejects.toThrow("REDIRECT:/admin/login");
    expect(await testDb.order.count()).toBe(0);
  });

  it("resets, then reports the cooldown", async () => {
    state.token = await createSessionToken("u1", new Date());
    const { resetDemoAction } = await import("@/app/admin/(app)/reset-action");
    expect(await resetDemoAction()).toEqual({ ok: true });
    expect(await testDb.order.count()).toBe(15);
    expect(state.revalidated).toEqual([["/"], ["/admin", "layout"]]);
    state.revalidated = [];
    const again = await resetDemoAction();
    expect(again).toMatchObject({ ok: false, retryAfterSec: expect.any(Number) });
    expect(state.revalidated).toEqual([]);
  });
});
