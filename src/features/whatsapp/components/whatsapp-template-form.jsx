"use client";
import { useState } from "react";
import { ChevronDown, ChevronUp, Loader2, Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useCreateWhatsappTemplate } from "@/hooks/use-whatsapp";
import { SimpleSelect } from "@/features/leads/components/shared";
import {
  TEMPLATE_TYPES,
  buildTemplateComponents,
  nextVariable,
  uniqueTokensInOrder,
  validatePositionalOrder,
} from "@/lib/whatsapp-template";
import { cn } from "@/lib/utils";
import WhatsappPhonePreview from "./whatsapp-phone-preview";

const LANGUAGES = [
  { value: "en_US", label: "English (US)" },
  { value: "en", label: "English" },
  { value: "en_GB", label: "English (UK)" },
  { value: "hi", label: "Hindi" },
];

const empty = {
  name: "",
  language: "en_US",
  header_type: "NONE",
  header_text: "",
  body_text: "",
  footer_text: "",
  variable_examples: { header: {}, body: {} },
  buttons: [],
};

// Two-step template builder with a live phone preview (BW Task's
// WhatsappTemplateForm, Standard and Buttons types).
export default function WhatsappTemplateForm({ onDone }) {
  const [category, setCategory] = useState("UTILITY");
  const [type, setType] = useState("simple");
  const [step, setStep] = useState(1);
  const [v, setV] = useState(empty);
  const create = useCreateWhatsappTemplate({ onSuccess: () => onDone?.() });
  const set = (patch) => setV((cur) => ({ ...cur, ...patch }));
  const setExample = (part, token, value) =>
    setV((cur) => ({ ...cur, variable_examples: { ...cur.variable_examples, [part]: { ...cur.variable_examples[part], [token]: value } } }));

  const components = buildTemplateComponents(type, v);
  const headerTokens = v.header_type === "TEXT" ? uniqueTokensInOrder(v.header_text) : [];
  const bodyTokens = uniqueTokensInOrder(v.body_text);
  const orderWarning = validatePositionalOrder(v.body_text) || (v.header_type === "TEXT" ? validatePositionalOrder(v.header_text) : null);
  const nameOk = /^[a-z0-9_]+$/.test(v.name);
  const missingSamples = [...headerTokens.map((t) => v.variable_examples.header[t]), ...bodyTokens.map((t) => v.variable_examples.body[t])].some((x) => !x);

  const submit = () =>
    create.mutate({ name: v.name, category, language: v.language, parameter_format: "positional", components });

  return (
    <div className="grid gap-5 md:grid-cols-[1fr_280px]">
      <div className="max-h-[70vh] space-y-3 overflow-y-auto pr-1">
        <Section title="1. Name, category and type" open={step === 1} onToggle={() => setStep(step === 1 ? 2 : 1)}>
          <div className="space-y-1.5">
            <Label htmlFor="tpl-name">Template name</Label>
            <Input
              id="tpl-name"
              value={v.name}
              onChange={(e) => set({ name: e.target.value.toLowerCase().replace(/\s+/g, "_") })}
              placeholder="e.g. appointment_reminder"
            />
            {v.name && !nameOk && <p className="text-destructive text-xs">Lowercase letters, numbers and underscores only.</p>}
          </div>
          <div className="space-y-1.5">
            <Label>Language</Label>
            <SimpleSelect value={v.language} onChange={(lang) => set({ language: lang ?? "en_US" })} options={LANGUAGES} />
          </div>
          <div>
            <p className="mb-2 text-sm font-medium">Category</p>
            <div className="flex flex-wrap gap-2">
              {Object.keys(TEMPLATE_TYPES).map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategory(cat)}
                  className={cn(
                    "rounded-full border px-3 py-1 text-sm capitalize",
                    category === cat ? "border-primary bg-primary/10 text-primary" : "text-muted-foreground",
                  )}
                >
                  {cat.toLowerCase()}
                </button>
              ))}
            </div>
            <p className="text-muted-foreground mt-1 text-xs">
              Utility: about an appointment or treatment the patient asked for. Marketing: offers and reminders to come back. Meta checks this.
            </p>
          </div>
          <div className="space-y-2">
            <p className="text-sm font-medium">Type</p>
            {TEMPLATE_TYPES[category].map((t) => (
              <label key={t.key} className={cn("flex cursor-pointer items-start gap-3 rounded-xl border p-3", type === t.key && "border-primary bg-primary/5")}>
                <input type="radio" className="mt-1" checked={type === t.key} onChange={() => setType(t.key)} />
                <span>
                  <span className="block text-sm font-medium">{t.label}</span>
                  <span className="text-muted-foreground block text-xs">{t.description}</span>
                </span>
              </label>
            ))}
          </div>
          <div className="text-end">
            <Button size="sm" disabled={!nameOk} onClick={() => setStep(2)}>
              Next
            </Button>
          </div>
        </Section>

        <Section title="2. Draft your template" open={step === 2} onToggle={() => setStep(step === 2 ? 1 : 2)}>
          <div className="space-y-1.5">
            <Label>Header</Label>
            <SimpleSelect
              value={v.header_type}
              onChange={(h) => set({ header_type: h ?? "NONE" })}
              options={[
                { value: "NONE", label: "No header" },
                { value: "TEXT", label: "Text" },
              ]}
            />
            {v.header_type === "TEXT" && (
              <div className="flex gap-2">
                <Input value={v.header_text} maxLength={60} onChange={(e) => set({ header_text: e.target.value })} placeholder="Header text (max 60)" />
                <Button type="button" variant="outline" size="sm" onClick={() => set({ header_text: `${v.header_text}${nextVariable(v.header_text)}` })}>
                  <Plus className="size-3.5" /> Variable
                </Button>
              </div>
            )}
          </div>
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <Label htmlFor="tpl-body">Body</Label>
              <Button type="button" variant="outline" size="sm" onClick={() => set({ body_text: `${v.body_text}${nextVariable(v.body_text)}` })}>
                <Plus className="size-3.5" /> Add variable
              </Button>
            </div>
            <Textarea
              id="tpl-body"
              rows={5}
              maxLength={1024}
              value={v.body_text}
              onChange={(e) => set({ body_text: e.target.value })}
              placeholder="Hi {{1}}, this is a reminder of your appointment on {{2}}."
            />
            <p className="text-muted-foreground text-xs">Use *bold*, _italic_ and ~strikethrough~. Variables are numbered {"{{1}}"}, {"{{2}}"} in order.</p>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="tpl-footer">Footer (optional)</Label>
            <Input id="tpl-footer" value={v.footer_text} maxLength={60} onChange={(e) => set({ footer_text: e.target.value })} placeholder="e.g. Reply STOP to opt out" />
          </div>

          {type === "buttons" && <ButtonsEditor buttons={v.buttons} onChange={(buttons) => set({ buttons })} />}

          {(headerTokens.length > 0 || bodyTokens.length > 0) && (
            <div className="bg-muted/40 space-y-3 rounded-xl border p-3">
              <div>
                <p className="text-sm font-medium">Variable samples</p>
                <p className="text-muted-foreground text-xs">Meta needs a sample for each variable to review the template. Samples aren&apos;t sent to patients.</p>
              </div>
              {[
                ["header", headerTokens],
                ["body", bodyTokens],
              ].map(([part, tokens]) =>
                tokens.map((token) => (
                  <div key={`${part}-${token}`} className="flex items-center gap-2">
                    <span className="bg-background w-20 shrink-0 rounded border px-2 py-1.5 text-center text-xs capitalize">
                      {part} {`{{${token}}}`}
                    </span>
                    <Input value={v.variable_examples[part][token] ?? ""} onChange={(e) => setExample(part, token, e.target.value)} placeholder={part === "body" && token === "1" ? "e.g. Asha" : "Sample value"} />
                  </div>
                )),
              )}
            </div>
          )}

          {orderWarning && <p className="text-destructive text-xs">{orderWarning}</p>}
          <div className="text-end">
            <Button disabled={!nameOk || !v.body_text.trim() || !!orderWarning || missingSamples || create.isLoading} onClick={submit}>
              {create.isLoading && <Loader2 className="size-4 animate-spin" />} Submit to Meta
            </Button>
          </div>
        </Section>
      </div>
      <div className="self-start">
        <p className="text-muted-foreground mb-2 text-center text-xs font-medium">Sample preview</p>
        <WhatsappPhonePreview components={components} />
        <p className="text-muted-foreground mt-2 text-center text-xs">Meta usually reviews templates within minutes to a few hours.</p>
      </div>
    </div>
  );
}

function Section({ title, open, onToggle, children }) {
  return (
    <div className="rounded-xl border">
      <button type="button" onClick={onToggle} className="flex w-full items-center justify-between p-3 text-left font-medium">
        <span>{title}</span>
        {open ? <ChevronUp className="size-4" /> : <ChevronDown className="size-4" />}
      </button>
      {open && <div className="space-y-4 border-t p-3">{children}</div>}
    </div>
  );
}

function ButtonsEditor({ buttons, onChange }) {
  const update = (i, patch) => onChange(buttons.map((b, j) => (j === i ? { ...b, ...patch } : b)));
  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <Label>Buttons</Label>
        <Button type="button" variant="outline" size="sm" disabled={buttons.length >= 3} onClick={() => onChange([...buttons, { type: "QUICK_REPLY", text: "" }])}>
          <Plus className="size-3.5" /> Add button
        </Button>
      </div>
      {buttons.map((b, i) => (
        <div key={i} className="grid gap-2 rounded-xl border p-2 sm:grid-cols-[150px_1fr_auto]">
          <SimpleSelect
            value={b.type}
            onChange={(t) => update(i, { type: t ?? "QUICK_REPLY" })}
            options={[
              { value: "QUICK_REPLY", label: "Quick reply" },
              { value: "URL", label: "Visit website" },
              { value: "PHONE_NUMBER", label: "Call phone" },
            ]}
          />
          <div className="space-y-2">
            <Input value={b.text} maxLength={25} onChange={(e) => update(i, { text: e.target.value })} placeholder="Button text (max 25)" />
            {b.type === "URL" && <Input value={b.url ?? ""} onChange={(e) => update(i, { url: e.target.value })} placeholder="https://…" />}
            {b.type === "PHONE_NUMBER" && <Input value={b.phone_number ?? ""} onChange={(e) => update(i, { phone_number: e.target.value })} placeholder="+91 98xxx xxxxx" />}
          </div>
          <Button type="button" variant="ghost" size="icon" onClick={() => onChange(buttons.filter((_, j) => j !== i))} aria-label="Remove button">
            <Trash2 className="size-4" />
          </Button>
        </div>
      ))}
    </div>
  );
}
