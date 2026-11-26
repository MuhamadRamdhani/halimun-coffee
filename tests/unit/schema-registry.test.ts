import { describe, expect, it, vi } from "vitest";

describe("client schema registry", () => {
  it("survives module re-evaluation", async () => {
    const first = await import("@/server/prisma-client");
    const client = first.createPrismaClient("postgresql://u:p@localhost:5432/d?schema=test");
    vi.resetModules();
    const second = await import("@/server/prisma-client");
    expect(second).not.toBe(first);
    expect(second.schemaOf(client)).toBe("test");
  });
});
