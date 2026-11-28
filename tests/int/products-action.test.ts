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
  await resetDemo(testDb, new Date());
  state.token = undefined;
  state.revalidated = [];
});

const values = { price250: "25", price1000: "80", notes: "Cocoa, citrus", shelfKg: "2", active: true };

describe("saveProductAction", () => {
  it("requires a session and changes nothing without one", async () => {
    const { saveProductAction } = await import("@/app/admin/(app)/beans/actions");
    await expect(saveProductAction("gayo", values)).rejects.toThrow("REDIRECT:/admin/login");
    expect((await testDb.product.findUniqueOrThrow({ where: { slug: "gayo" } })).price250Cents).not.toBe(2500);
  });

  it("saves and revalidates the store, beans page and admin layout", async () => {
    state.token = await createSessionToken("u1", new Date());
    const { saveProductAction } = await import("@/app/admin/(app)/beans/actions");
    expect(await saveProductAction("gayo", values)).toEqual({ ok: true });
    expect(state.revalidated).toEqual([["/"], ["/admin/beans"], ["/admin", "layout"]]);
  });

  it("does not revalidate a rejected save", async () => {
    state.token = await createSessionToken("u1", new Date());
    const { saveProductAction } = await import("@/app/admin/(app)/beans/actions");
    expect(await saveProductAction("gayo", { ...values, price250: "1" })).toMatchObject({ ok: false });
    expect(state.revalidated).toEqual([]);
  });
});
