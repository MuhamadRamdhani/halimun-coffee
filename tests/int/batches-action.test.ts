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

let gayo = "";

beforeEach(async () => {
  await resetTestDb();
  await resetDemo(testDb, new Date());
  gayo = (await testDb.product.findUniqueOrThrow({ where: { slug: "gayo" } })).id;
  state.token = undefined;
  state.revalidated = [];
});

const values = () => ({ productId: gayo, greenKg: "5", roastedKg: "4.2", firstCrack: "8:40", drop: "10:45", dropTemp: "207", agtron: "58", notes: "" });

describe("logBatchAction", () => {
  it("requires a session and changes nothing without one", async () => {
    const { logBatchAction } = await import("@/app/admin/(app)/batches/actions");
    await expect(logBatchAction(values())).rejects.toThrow("REDIRECT:/admin/login");
    expect(await testDb.roastBatch.count()).toBe(24);
    expect((await testDb.product.findUniqueOrThrow({ where: { id: gayo } })).greenStockKg.toString()).toBe("18.5");
  });

  it("saves with a session and revalidates the admin layout", async () => {
    state.token = await createSessionToken("u1", new Date());
    const { logBatchAction } = await import("@/app/admin/(app)/batches/actions");
    expect(await logBatchAction(values())).toMatchObject({ ok: true, stockKg: 13.5 });
    expect(state.revalidated).toEqual([["/admin", "layout"]]);
  });

  it("does not revalidate a rejected save", async () => {
    state.token = await createSessionToken("u1", new Date());
    const { logBatchAction } = await import("@/app/admin/(app)/batches/actions");
    expect(await logBatchAction({ ...values(), greenKg: "99" })).toMatchObject({ ok: false });
    expect(state.revalidated).toEqual([]);
  });
});
