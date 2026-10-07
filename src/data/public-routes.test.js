import { describe, it, expect } from "vitest";
import { isPublicPath } from "./public-routes";

describe("isPublicPath", () => {
  it("allows login and hosted forms without a session", () => {
    expect(isPublicPath("/")).toBe(true);
    expect(isPublicPath("/f/implant-enquiry-abc123")).toBe(true);
  });
  it("protects everything else", () => {
    expect(isPublicPath("/leads")).toBe(false);
    expect(isPublicPath("/forms")).toBe(false);
    expect(isPublicPath("/f")).toBe(false);
  });
});
