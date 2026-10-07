"use client";
import { useEffect, useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { getPublicForm, submitPublicForm } from "@/services/leads-module-service";
import { CustomFieldInput } from "@/features/leads/components/shared";
import { cn } from "@/lib/utils";

// Visitor-facing form (share link / iframe embed). No login.
export default function PublicForm({ slug }) {
  const [def, setDef] = useState(null);
  const [error, setError] = useState(null);
  const [values, setValues] = useState({});
  const [fieldErrors, setFieldErrors] = useState({});
  const [hp, setHp] = useState("");
  const [sending, setSending] = useState(false);
  const [done, setDone] = useState(null);

  useEffect(() => {
    getPublicForm(slug)
      .then((res) => setDef(res.data))
      .catch((e) => setError(e?.message ?? "This form is not available."));
  }, [slug]);

  const sections = useMemo(() => {
    const out = [];
    for (const field of def?.fields ?? []) {
      const name = field.section ?? "";
      const last = out[out.length - 1];
      if (last && last.name === name) last.fields.push(field);
      else out.push({ name, fields: [field] });
    }
    return out;
  }, [def]);

  const submit = async (e) => {
    e.preventDefault();
    setSending(true);
    setFieldErrors({});
    try {
      const res = await submitPublicForm(slug, { values, _token: def.token, ...(def.honeypot_field ? { _hp: hp } : {}) });
      if (res.data.redirect_url) window.top.location.href = res.data.redirect_url;
      else setDone(res.data.message);
    } catch (err) {
      if (err?.code === "INVALID_FIELDS") setFieldErrors(err.details?.errors ?? {});
      else setError(err?.message ?? "Couldn't send. Please try again.");
    } finally {
      setSending(false);
    }
  };

  if (error && !def) return <Shell><p className="text-center text-muted-foreground">{error}</p></Shell>;
  if (!def) return <Shell><p className="text-center text-muted-foreground">Loading…</p></Shell>;
  if (done) {
    return (
      <Shell>
        <div className="py-10 text-center">
          <p className="text-lg font-semibold">{done}</p>
        </div>
      </Shell>
    );
  }

  const accent = def.theme_color ?? undefined;
  return (
    <Shell>
      <form onSubmit={submit} className="space-y-5" noValidate>
        <div>
          <h1 className="text-2xl font-bold">{def.title}</h1>
          {def.description && <p className="mt-1 text-sm text-muted-foreground">{def.description}</p>}
        </div>

        {sections.map((section) => (
          <fieldset key={section.name || "main"} className="space-y-4">
            {section.name && <legend className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">{section.name}</legend>}
            <div className="grid grid-cols-2 gap-4">
              {section.fields.map((field) => (
                <div key={field.key} className={cn("space-y-1.5", field.width === "half" ? "col-span-2 sm:col-span-1" : "col-span-2")}>
                  <Label htmlFor={`f-${field.key}`}>
                    {field.label}
                    {field.required && <span className="text-red-600"> *</span>}
                  </Label>
                  {field.source === "core" ? (
                    field.type === "textarea" ? (
                      <Textarea
                        id={`f-${field.key}`}
                        rows={4}
                        placeholder={field.placeholder ?? ""}
                        value={values[field.key] ?? ""}
                        onChange={(e) => setValues((v) => ({ ...v, [field.key]: e.target.value }))}
                      />
                    ) : (
                      <Input
                        id={`f-${field.key}`}
                        type={field.type === "email" ? "email" : field.type === "phone" ? "tel" : "text"}
                        autoComplete={field.key === "full_name" ? "name" : field.key === "phone" ? "tel" : field.key === "email" ? "email" : "off"}
                        placeholder={field.placeholder ?? ""}
                        value={values[field.key] ?? ""}
                        onChange={(e) => setValues((v) => ({ ...v, [field.key]: e.target.value }))}
                      />
                    )
                  ) : (
                    <CustomFieldInput
                      id={`f-${field.key}`}
                      field={{ field_type: field.type, options: field.options ?? [] }}
                      value={values[field.key]}
                      onChange={(value) => setValues((v) => ({ ...v, [field.key]: value }))}
                    />
                  )}
                  {fieldErrors[field.key] && <p className="text-xs text-red-600">{fieldErrors[field.key]}</p>}
                </div>
              ))}
            </div>
          </fieldset>
        ))}

        {def.honeypot_field && (
          // Hidden from people; bots that fill every field reveal themselves.
          <div aria-hidden="true" className="absolute -left-[9999px] h-0 w-0 overflow-hidden">
            <label htmlFor="f-website">Website</label>
            <input id="f-website" tabIndex={-1} autoComplete="off" value={hp} onChange={(e) => setHp(e.target.value)} />
          </div>
        )}

        {error && <p className="text-sm text-red-600">{error}</p>}
        <Button type="submit" className="w-full" disabled={sending} style={accent ? { backgroundColor: accent } : undefined}>
          {sending ? "Sending…" : def.submit_label}
        </Button>
      </form>
    </Shell>
  );
}

function Shell({ children }) {
  return (
    <main className="flex min-h-screen items-start justify-center bg-muted/50 p-4 sm:p-8">
      <div className="w-full max-w-xl rounded-lg bg-card p-6 shadow-sm sm:p-8">{children}</div>
    </main>
  );
}
