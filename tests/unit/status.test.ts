import { describe, expect, it } from "vitest";
import { isOneStep, nextStatus, prevStatus, STATUS_LABEL } from "@/lib/status";

describe("status", () => {
  it("walks forward and back", () => {
    expect(nextStatus("packed")).toBe("shipped");
    expect(nextStatus("shipped")).toBeNull();
    expect(prevStatus("new")).toBeNull();
    expect(prevStatus("packed")).toBe("roasting");
  });
  it("detects single steps", () => {
    expect(isOneStep("new", "packed")).toBe(false);
    expect(isOneStep("new", "roasting")).toBe(true);
    expect(isOneStep("packed", "roasting")).toBe(true);
    expect(isOneStep("new", "new")).toBe(false);
  });
  it("has labels", () => {
    expect(STATUS_LABEL.new).toBe("New");
  });
});
