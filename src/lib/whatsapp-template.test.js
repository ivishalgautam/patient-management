import { describe, expect, it } from "vitest";
import { buildTemplateComponents, countBodyVariables, nextVariable, uniqueTokensInOrder, validatePositionalOrder } from "./whatsapp-template";

describe("whatsapp template helpers", () => {
  it("finds distinct variables in order and the next one to add", () => {
    expect(uniqueTokensInOrder("Hi {{1}}, {{2}} at {{ 1 }}")).toEqual(["1", "2"]);
    expect(nextVariable("Hi {{1}}")).toBe("{{2}}");
  });

  it("requires variables numbered 1, 2, 3 with no gaps", () => {
    expect(validatePositionalOrder("{{1}} {{2}}")).toBeNull();
    expect(validatePositionalOrder("{{1}} {{3}}")).toMatch(/\{\{2\}\}/);
  });

  it("builds Meta components with samples and buttons", () => {
    const components = buildTemplateComponents("buttons", {
      header_type: "NONE",
      body_text: "Hi {{1}}",
      footer_text: "Reply STOP",
      variable_examples: { body: { 1: "Asha" } },
      buttons: [{ type: "QUICK_REPLY", text: "Confirm" }, { type: "QUICK_REPLY", text: "" }],
    });
    expect(components).toEqual([
      { type: "BODY", text: "Hi {{1}}", example: { body_text: [["Asha"]] } },
      { type: "FOOTER", text: "Reply STOP" },
      { type: "BUTTONS", buttons: [{ type: "QUICK_REPLY", text: "Confirm" }] },
    ]);
    expect(countBodyVariables(components)).toBe(1);
  });
});
