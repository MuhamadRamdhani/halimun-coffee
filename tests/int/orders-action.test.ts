import { beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { createSessionToken } from "@/lib/session";
import { sessionCookieName } from "@/lib/session-cookie";
import { resetDemo } from "@/server/services/demo";
import { resetTestDb, testDb } from "./helpers";

const state = vi.hoisted(() => ({ ip: "9.9.9.9", token: undefined as string | undefined, revalidated: [] as unknown[][] }));

vi.mock("next/headers", () => ({
  headers: async () => new Headers({ "x-real-ip": state.ip }),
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
  await resetDemo(testDb, new Date("2026-12-01T03:00:00Z"));
  state.token = undefined;
  state.revalidated = [];
});

describe("moveOrderAction", () => {
  it("requires a session and changes nothing without one", async () => {
    const { moveOrderAction } = await import("@/app/admin/(app)/orders/actions");
    await expect(moveOrderAction(1062, "new", "roasting")).rejects.toThrow("REDIRECT:/admin/login");
    expect((await testDb.order.findFirstOrThrow({ where: { number: 1062 } })).status).toBe("new");
    expect(sessionCookieName()).toBeTruthy();
  });

  it("moves the order and revalidates the layout and list", async () => {
    state.token = await createSessionToken("u1", new Date());
    const { moveOrderAction } = await import("@/app/admin/(app)/orders/actions");
    expect(await moveOrderAction(1062, "new", "roasting")).toEqual({ ok: true, status: "roasting" });
    expect(state.revalidated).toEqual([["/admin", "layout"], ["/admin/orders"]]);
  });

  it("rejects stale and malformed input without revalidating", async () => {
    state.token = await createSessionToken("u1", new Date());
    const { moveOrderAction } = await import("@/app/admin/(app)/orders/actions");
    expect(await moveOrderAction(1062, "packed", "shipped")).toMatchObject({ ok: false, message: expect.stringContaining("another tab") });
    expect(await moveOrderAction(1062, "bogus", "shipped")).toMatchObject({ ok: false });
    expect(await moveOrderAction(-1, "new", "roasting")).toMatchObject({ ok: false });
    expect(state.revalidated).toEqual([]);
  });
});
