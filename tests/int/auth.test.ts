import { beforeAll, describe, expect, it } from "vitest";
import { resetDemo } from "@/server/services/demo";
import { getDemoUserId, verifyCredentials } from "@/server/services/auth";
import { resetTestDb, testDb } from "./helpers";

describe("auth service", () => {
  beforeAll(async () => {
    await resetTestDb();
    await resetDemo(testDb, new Date("2026-12-01T03:00:00Z"));
  });

  it("accepts the demo credentials", async () => {
    const id = await verifyCredentials(testDb, "owner@halimun.demo", process.env.DEMO_PASSWORD || "roastday47");
    expect(id).toBe(await getDemoUserId(testDb));
  });

  it("normalises the email", async () => {
    const id = await verifyCredentials(testDb, "  Owner@Halimun.Demo ", process.env.DEMO_PASSWORD || "roastday47");
    expect(id).not.toBeNull();
  });

  it("rejects a wrong password, unknown email and empty input the same way", async () => {
    expect(await verifyCredentials(testDb, "owner@halimun.demo", "wrong-password")).toBeNull();
    expect(await verifyCredentials(testDb, "nobody@example.com", "roastday47")).toBeNull();
    expect(await verifyCredentials(testDb, "", "")).toBeNull();
  });
});
