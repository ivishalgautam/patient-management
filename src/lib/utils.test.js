import { describe, it, expect } from "vitest";
import { cn } from "./utils";
import { rupee } from "@/lib/intl";

describe("lib", () => {
  it("cn merges tailwind classes", () => {
    expect(cn("p-2", "p-4", false && "hidden")).toBe("p-4");
  });

  it("formats rupees", () => {
    expect(rupee.format(1500)).toContain("1,500");
  });
});
