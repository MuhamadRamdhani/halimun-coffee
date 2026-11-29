import { beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { resetDemo, resetDemoGuarded } from "@/server/services/demo";
import { resetTestDb, testDb } from "./helpers";

const state = vi.hoisted(() => ({ revalidated: [] as unknown[][] }));
vi.mock("next/cache", () => ({ revalidatePath: (...a: unknown[]) => state.revalidated.push(a) }));
vi.mock("@/server/db", () => ({ db: testDb }));

const T0 = new Date("2026-12-01T03:00:00Z");
const after = (sec: number) => new Date(T0.getTime() + sec * 1000);

describe("resetDemoGuarded", () => {
  beforeEach(async () => {
    await resetTestDb();
  });

  it("resets once, then refuses within five minutes", async () => {
    expect(await resetDemoGuarded(testDb, T0)).toEqual({ ok: true });
    expect(await testDb.order.count()).toBe(15);
    await testDb.order.deleteMany();
    const second = await resetDemoGuarded(testDb, after(60));
    expect(second).toMatchObject({ ok: false });
    if (second.ok) throw new Error("expected refusal");
    expect(second.retryAfterSec).toBeGreaterThan(0);
    expect(second.retryAfterSec).toBeLessThanOrEqual(300);
    expect(second.retryAfterSec).toBe(240);
    expect(await testDb.order.count()).toBe(0);
  });

  it("allows another reset after five minutes", async () => {
    await resetDemoGuarded(testDb, T0);
    expect(await resetDemoGuarded(testDb, after(299))).toMatchObject({ ok: false });
    expect(await resetDemoGuarded(testDb, after(300))).toEqual({ ok: true });
  });

  it("runs two simultaneous resetDemo calls one after the other without errors", async () => {
    await Promise.all([resetDemo(testDb, T0), resetDemo(testDb, T0)]);
    expect(await testDb.order.count()).toBe(15);
    expect(await testDb.product.count()).toBe(4);
  });

  it("lets only one of two simultaneous resets run", async () => {
    const results = await Promise.all([resetDemoGuarded(testDb, T0), resetDemoGuarded(testDb, T0)]);
    expect(results.filter((r) => r.ok)).toHaveLength(1);
    expect(await testDb.order.count()).toBe(15);
  });

  it("records the reset time", async () => {
    await resetDemoGuarded(testDb, T0);
    expect((await testDb.demoMeta.findUniqueOrThrow({ where: { id: 1 } })).lastResetAt.getTime()).toBe(T0.getTime());
  });
});

describe("cron route", () => {
  beforeAll(() => {
    process.env.CRON_SECRET = "cron-secret-for-tests-0123456789";
  });

  beforeEach(async () => {
    await resetTestDb();
    await resetDemo(testDb, new Date());
    await testDb.order.deleteMany();
    state.revalidated = [];
  });

  const call = async (header?: string) => {
    const { GET } = await import("@/app/api/cron/reset/route");
    return GET(new Request("http://localhost/api/cron/reset", { headers: header ? { authorization: header } : {} }));
  };

  it("rejects a missing or wrong secret and changes nothing", async () => {
    expect((await call()).status).toBe(401);
    expect((await call("Bearer wrong")).status).toBe(401);
    expect((await call("cron-secret-for-tests-0123456789")).status).toBe(401);
    expect(await testDb.order.count()).toBe(0);
    expect(state.revalidated).toEqual([]);
  });

  it("restores the demo data with the right secret", async () => {
    const res = await call("Bearer cron-secret-for-tests-0123456789");
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ ok: true });
    expect(await testDb.order.count()).toBe(15);
    expect(state.revalidated).toContainEqual(["/"]);
  });

  it("fails closed when the secret is not configured", async () => {
    const keep = process.env.CRON_SECRET;
    delete process.env.CRON_SECRET;
    expect((await call("Bearer ")).status).toBe(500);
    expect((await call("Bearer undefined")).status).toBe(500);
    process.env.CRON_SECRET = keep;
    expect(await testDb.order.count()).toBe(0);
  });
});
