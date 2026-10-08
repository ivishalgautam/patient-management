"use client";
import { useEffect } from "react";
import Link from "next/link";
import { Mail, MessageCircle } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { SimpleSelect } from "@/features/leads/components/shared";
import { useWhatsappTemplates } from "@/hooks/use-whatsapp";
import { countBodyVariables } from "@/lib/whatsapp-template";
import WhatsappPhonePreview from "@/features/whatsapp/components/whatsapp-phone-preview";

const PLACEHOLDERS = ["{{first_name}}", "{{name}}", "{{clinic}}"];

// WhatsApp template (+ a value per variable) and/or an email, for automatic
// rules and bulk messages. value: { whatsapp_template_id, variable_mapping,
// email_subject, email_body }.
export default function MessageContentEditor({ value, onChange, whatsappReady, emailReady, extraPlaceholders = [] }) {
  const { data: templates = [] } = useWhatsappTemplates({ status: "APPROVED" });
  const template = templates.find((t) => t.id === value.whatsapp_template_id);
  const needed = template ? countBodyVariables(template.components) : 0;
  const set = (patch) => onChange({ ...value, ...patch });

  // Keep one mapping slot per template variable; the first defaults to the name.
  useEffect(() => {
    const mapping = value.variable_mapping ?? [];
    if (mapping.length === needed) return;
    onChange({
      ...value,
      variable_mapping: Array.from({ length: needed }, (_, i) => mapping[i] ?? (i === 0 ? { source: "recipient_name" } : { source: "static", value: "" })),
    });
  }, [needed]); // eslint-disable-line react-hooks/exhaustive-deps

  const updateSlot = (i, patch) => set({ variable_mapping: value.variable_mapping.map((m, j) => (j === i ? { ...m, ...patch } : m)) });

  return (
    <div className="grid gap-5 lg:grid-cols-2">
      <section className="space-y-3 rounded-xl border p-4">
        <div className="flex items-center gap-2">
          <MessageCircle className="size-4 text-emerald-600" />
          <h4 className="font-medium">WhatsApp</h4>
        </div>
        {!whatsappReady && (
          <p className="text-muted-foreground text-xs">
            Connect your WhatsApp number in{" "}
            <Link href="/settings/whatsapp" className="underline">
              WhatsApp setup
            </Link>{" "}
            to send WhatsApp messages.
          </p>
        )}
        <SimpleSelect
          value={value.whatsapp_template_id}
          onChange={(id) => set({ whatsapp_template_id: id })}
          emptyLabel="Don't send on WhatsApp"
          options={templates.map((t) => ({ value: t.id, label: `${t.name} (${t.category.toLowerCase()})` }))}
        />
        {templates.length === 0 && (
          <p className="text-muted-foreground text-xs">
            No approved templates.{" "}
            <Link href="/whatsapp/templates" className="underline">
              Create one
            </Link>{" "}
            — WhatsApp only allows approved templates for messages the patient didn&apos;t start.
          </p>
        )}
        {template && (
          <>
            {(value.variable_mapping ?? []).map((slot, i) => (
              <div key={i} className="grid items-center gap-2 sm:grid-cols-[52px_150px_1fr]">
                <span className="bg-muted rounded border px-2 py-1.5 text-center font-mono text-xs">{`{{${i + 1}}}`}</span>
                <SimpleSelect
                  value={slot.source}
                  onChange={(source) => updateSlot(i, { source: source ?? "static" })}
                  options={[
                    { value: "recipient_name", label: "Patient's name" },
                    { value: "static", label: "Fixed text" },
                  ]}
                />
                {slot.source === "static" ? (
                  <Input value={slot.value ?? ""} onChange={(e) => updateSlot(i, { value: e.target.value })} placeholder="Same for everyone" />
                ) : (
                  <span className="text-muted-foreground text-xs">First name, e.g. &quot;Asha&quot;</span>
                )}
              </div>
            ))}
            <div className="mx-auto max-w-64">
              <WhatsappPhonePreview components={template.components} />
            </div>
          </>
        )}
      </section>

      <section className="space-y-3 rounded-xl border p-4">
        <div className="flex items-center gap-2">
          <Mail className="size-4 text-sky-600" />
          <h4 className="font-medium">Email</h4>
        </div>
        {!emailReady && (
          <p className="text-xs text-amber-600">
            No email account is connected, so emails won&apos;t be sent.{" "}
            <Link href="/settings/email" className="underline">
              Set up email
            </Link>
          </p>
        )}
        <div className="space-y-1.5">
          <Label htmlFor="pm-subject">Subject</Label>
          <Input id="pm-subject" value={value.email_subject ?? ""} onChange={(e) => set({ email_subject: e.target.value })} placeholder="Leave empty to skip email" maxLength={255} />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="pm-body">Message</Label>
          <Textarea id="pm-body" rows={8} value={value.email_body ?? ""} onChange={(e) => set({ email_body: e.target.value })} maxLength={5000} />
          <p className="text-muted-foreground text-xs">
            Fill-ins: {[...PLACEHOLDERS, ...extraPlaceholders].map((p) => <code key={p} className="bg-muted mr-1 rounded px-1">{p}</code>)}
          </p>
        </div>
      </section>
    </div>
  );
}
