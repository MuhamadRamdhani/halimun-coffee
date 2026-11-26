import { describe, expect, it } from "vitest";
import { qualify } from "@/server/prisma-client";

describe("qualify", () => {
  it("quotes valid schema and table names", () => {
    expect(qualify("test", "Order")).toBe('"test"."Order"');
    expect(qualify("public", "RateLimitHit")).toBe('"public"."RateLimitHit"');
  });
  it("rejects injection attempts", () => {
    expect(() => qualify('x"; DROP TABLE "Order"; --', "Order")).toThrow(/Invalid/);
    expect(() => qualify("public", 'Order"')).toThrow(/Invalid/);
    expect(() => qualify("", "Order")).toThrow(/Invalid/);
  });
});
