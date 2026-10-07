import { describe, it, expect, vi } from "vitest";

vi.mock("sonner", () => ({ toast: { success: vi.fn() } }));
const { toast } = await import("sonner");
const { showPatientCredentials } = await import("./patient-credentials");

describe("showPatientCredentials", () => {
  it("shows username and temporary password in a sticky toast", () => {
    expect(
      showPatientCredentials({ user: { username: "ddss12" }, temporary_password: "Ab3dEf7hJk" }),
    ).toBe(true);
    const [, opts] = toast.success.mock.calls[0];
    expect(opts.description).toContain("ddss12");
    expect(opts.description).toContain("Ab3dEf7hJk");
    expect(opts.duration).toBe(Infinity);
  });

  it("does nothing when no password was generated", () => {
    expect(showPatientCredentials({ user: { username: "doc1" } })).toBe(false);
  });
});
