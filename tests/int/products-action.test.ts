import { beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { createSessionToken } from "@/lib/session";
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

describe("admin write rate limit", () => {
  it("blocks the 31st write from one ip but not another ip", async () => {
    state.token = await createSessionToken("u1", new Date());
    const { saveProductAction } = await import("@/app/admin/(app)/beans/actions");
    for (let i = 0; i < 30; i++) expect(await saveProductAction("gayo", values)).toEqual({ ok: true });
    const blocked = await saveProductAction("gayo", values);
    expect(blocked).toMatchObject({ ok: false, message: expect.stringMatching(/too many/i) });
    state.ip = "8.8.8.8";
    expect(await saveProductAction("gayo", values)).toEqual({ ok: true });
  });

  it("shares the budget across the other admin write actions", async () => {
    state.token = await createSessionToken("u1", new Date());
    const { saveProductAction } = await import("@/app/admin/(app)/beans/actions");
    const { moveOrderAction } = await import("@/app/admin/(app)/orders/actions");
    const { logBatchAction } = await import("@/app/admin/(app)/batches/actions");
    for (let i = 0; i < 30; i++) await saveProductAction("gayo", values);
    expect(await moveOrderAction(1, "new", "roasting")).toMatchObject({ ok: false, message: expect.stringMatching(/too many/i) });
    expect(await logBatchAction({})).toMatchObject({ ok: false, message: expect.stringMatching(/too many/i) });
  });
});
