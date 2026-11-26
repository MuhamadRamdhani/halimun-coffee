import { describe, expect, it } from "vitest";
import { maskAddress, maskEmail } from "@/lib/mask";

describe("mask", () => {
  it("masks the email local part", () => {
    expect(maskEmail("rina@example.com")).toBe("r***@example.com");
  });
  it("hides the address but keeps the city", () => {
    expect(maskAddress("Bandung")).toBe("Address hidden · Bandung");
  });
});
