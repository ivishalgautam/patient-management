// Helpers for WhatsApp templates (BW Task's whatsapp-template-builder /
// -variables libs, for the "Standard" and "Buttons" template types).

export const TEMPLATE_TYPES = {
  MARKETING: [
    { key: "simple", label: "Standard", description: "Header, body and footer text — offers, recall reminders, news." },
    { key: "buttons", label: "With buttons", description: "Adds quick replies, a website link or a call button." },
  ],
  UTILITY: [
    { key: "simple", label: "Standard", description: "Appointment confirmations, reminders and updates." },
    { key: "buttons", label: "With buttons", description: "Adds quick replies (e.g. Confirm / Reschedule) or links." },
  ],
};

// Distinct {{n}} tokens in order of first appearance.
export function uniqueTokensInOrder(text = "") {
  const seen = [];
  for (const m of text.matchAll(/\{\{\s*(\d+)\s*\}\}/g)) if (!seen.includes(m[1])) seen.push(m[1]);
  return seen;
}

// Meta wants {{1}}, {{2}}, … with no gaps or skipped numbers.
export function validatePositionalOrder(text = "") {
  const tokens = uniqueTokensInOrder(text).map(Number);
  for (let i = 0; i < tokens.length; i++) {
    if (tokens[i] !== i + 1) return `Use {{${i + 1}}} next — variables must be numbered 1, 2, 3 in order.`;
  }
  return null;
}

export function nextVariable(text = "") {
  return `{{${uniqueTokensInOrder(text).length + 1}}}`;
}

const example = (text, samples = {}, kind) => {
  const tokens = uniqueTokensInOrder(text);
  if (!tokens.length) return null;
  const values = tokens.map((t) => samples?.[t] || `sample ${t}`);
  return kind === "header" ? { header_text: values } : { body_text: [values] };
};

export function buildTemplateComponents(type, v) {
  const components = [];
  if (v.header_type === "TEXT" && v.header_text) {
    const ex = example(v.header_text, v.variable_examples?.header, "header");
    components.push({ type: "HEADER", format: "TEXT", text: v.header_text, ...(ex ? { example: ex } : {}) });
  }
  const bodyEx = example(v.body_text, v.variable_examples?.body, "body");
  components.push({ type: "BODY", text: v.body_text || "", ...(bodyEx ? { example: bodyEx } : {}) });
  if (v.footer_text) components.push({ type: "FOOTER", text: v.footer_text });
  if (type === "buttons") {
    const buttons = (v.buttons || [])
      .filter((b) => b.text)
      .map((b) =>
        b.type === "URL"
          ? { type: "URL", text: b.text, url: b.url }
          : b.type === "PHONE_NUMBER"
            ? { type: "PHONE_NUMBER", text: b.text, phone_number: b.phone_number }
            : { type: "QUICK_REPLY", text: b.text },
      );
    if (buttons.length) components.push({ type: "BUTTONS", buttons });
  }
  return components;
}

// What has to be filled in before a template can be sent.
export function templateVariableFields(template) {
  const fields = { header: null, bodyCount: 0 };
  for (const c of template?.components || []) {
    if (c.type === "HEADER") {
      if (["IMAGE", "DOCUMENT", "VIDEO"].includes(c.format)) fields.header = { type: c.format.toLowerCase() };
      else if (c.format === "TEXT" && c.text?.includes("{{")) fields.header = { type: "text", count: uniqueTokensInOrder(c.text).length };
    }
    if (c.type === "BODY") fields.bodyCount = uniqueTokensInOrder(c.text).length;
  }
  return fields;
}

export const needsVariables = (template) => {
  const f = templateVariableFields(template);
  return f.bodyCount > 0 || !!f.header;
};

export const bodyText = (template) => template?.components?.find((c) => c.type === "BODY")?.text || "";
export const headline = (template) => {
  const header = template?.components?.find((c) => c.type === "HEADER");
  if (header?.format === "TEXT" && header.text) return header.text;
  return String(template?.name ?? "")
    .replace(/_/g, " ")
    .replace(/\b\w/g, (ch) => ch.toUpperCase());
};

// WhatsApp formatting: *bold*, _italic_, ~strike~, ```mono```.
export function formatWhatsappText(text = "") {
  return String(text).split(/(\*[^*\n]+\*|_[^_\n]+_|~[^~\n]+~|```[^`]+```)/g);
}

// Number of distinct {{n}} variables in a template's body.
export const countBodyVariables = (components = []) => uniqueTokensInOrder(components.find((c) => c.type === "BODY")?.text || "").length;
