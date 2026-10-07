import { describe, it, expect, vi } from "vitest";

vi.mock("@/hooks/use-leads-module", () => ({ useOwners: () => ({ data: [] }) }));
const { displayCustomValue } = await import("./shared");

describe("displayCustomValue", () => {
  it("formats values by field type", () => {
    expect(displayCustomValue({ field_type: "multi_select" }, ["Implants", "Whitening"])).toBe("Implants, Whitening");
    expect(displayCustomValue({ field_type: "checkbox" }, true)).toBe("Yes");
    expect(displayCustomValue({ field_type: "checkbox" }, false)).toBe("No");
    expect(displayCustomValue({ field_type: "text" }, "")).toBe("—");
    expect(displayCustomValue({ field_type: "number" }, 2500)).toBe("2500");
  });
});
