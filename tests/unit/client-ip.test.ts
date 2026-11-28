import { describe, expect, it } from "vitest";
import { clientIp } from "@/lib/client-ip";

const h = (init: Record<string, string>) => new Headers(init);

describe("clientIp", () => {
  it("prefers x-real-ip", () => {
    expect(clientIp(h({ "x-real-ip": " 9.9.9.9 ", "x-forwarded-for": "1.1.1.1, 2.2.2.2" }))).toBe("9.9.9.9");
  });

  it("uses the right-most forwarded entry", () => {
    expect(clientIp(h({ "x-forwarded-for": "6.6.6.6, 2.2.2.2" }))).toBe("2.2.2.2");
  });

  it("falls back to local", () => {
    expect(clientIp(h({}))).toBe("local");
  });
});
