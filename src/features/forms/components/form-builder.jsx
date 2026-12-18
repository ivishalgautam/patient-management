"use client";
import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowDown, ArrowUp, Copy, Trash2 } from "lucide-react";
import { toast } from "@/lib/toast";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  useCreateForm,
  useCustomFields,
  useForm,
  usePipelines,
  useUpdateForm,
} from "@/hooks/use-leads-module";
import { getFormSubmissions } from "@/services/leads-module-service";
import { useQuery } from "@tanstack/react-query";
import { NONE, OwnerSelect, SimpleSelect, formatDateTime } from "@/features/leads/components/shared";

const CORE = { full_name: "Full name", phone: "Phone", email: "Email", notes: "Message" };
const DEFAULT_FIELDS = [
  { source: "core", core_key: "full_name", is_required: true, width: "full" },
  { source: "core", core_key: "phone", is_required: true, width: "half" },
  { source: "core", core_key: "email", is_required: false, width: "half" },
  { source: "core", core_key: "notes", is_required: false, width: "full" },
];

export default function FormBuilder({ id }) {
  const router = useRouter();
  const { data: existing } = useForm(id);
  const { data: pipelines = [] } = usePipelines();
  const { data: customFields = [] } = useCustomFields();
  const create = useCreateForm({ onSuccess: (res) => router.replace(`/forms/${res.data.id}`) });
  const update = useUpdateForm();
  const [form, setForm] = useState(null);

  useEffect(() => {
    if (id && existing) {
      setForm({
        name: existing.name,
        pipeline_id: existing.pipeline_id,
        stage_id: existing.stage_id,
        clinic_id: existing.clinic_id,
        is_active: existing.is_active,
        assignment: existing.assignment,
        fixed_owner_id: existing.fixed_owner_id,
        settings: existing.settings ?? {},
        fields: existing.fields.map((f) => ({
          source: f.source,
          core_key: f.core_key ?? undefined,
          custom_field_id: f.custom_field_id ?? undefined,
          label_override: f.label_override,
          placeholder: f.placeholder,
          is_required: f.is_required,
          section: f.section,
          width: f.width,
        })),
      });
    } else if (!id && pipelines.length && !form) {
      const pipeline = pipelines.find((p) => p.is_default) ?? pipelines[0];
      setForm({
        name: "",
        pipeline_id: pipeline.id,
        stage_id: pipeline.stages[0]?.id,
        is_active: true,
        assignment: "round_robin",
        fixed_owner_id: null,
        settings: { thank_you_message: "Thank you! We'll call you shortly.", source: "Website", spam: { honeypot: true, min_seconds: 3 } },
        fields: DEFAULT_FIELDS,
      });
    }
  }, [id, existing, pipelines, form]);

  const pipeline = useMemo(() => pipelines.find((p) => p.id === form?.pipeline_id), [pipelines, form?.pipeline_id]);
  if (!form) return <p className="text-sm text-muted-foreground">Loading…</p>;

  const set = (patch) => setForm((f) => ({ ...f, ...patch }));
  const setSettings = (patch) => setForm((f) => ({ ...f, settings: { ...f.settings, ...patch } }));
  const setField = (index, patch) =>
    setForm((f) => ({ ...f, fields: f.fields.map((x, i) => (i === index ? { ...x, ...patch } : x)) }));
  const moveField = (index, delta) =>
    setForm((f) => {
      const fields = [...f.fields];
      const target = index + delta;
      if (target < 0 || target >= fields.length) return f;
      [fields[index], fields[target]] = [fields[target], fields[index]];
      return { ...f, fields };
    });
  const used = new Set(form.fields.map((f) => f.core_key ?? f.custom_field_id));
  const available = [
    ...Object.entries(CORE)
      .filter(([k]) => !used.has(k))
      .map(([k, label]) => ({ value: `core:${k}`, label })),
    ...customFields.filter((c) => !used.has(c.id)).map((c) => ({ value: `custom:${c.id}`, label: c.label })),
  ];
  const labelOf = (f) => f.label_override || (f.source === "core" ? CORE[f.core_key] : customFields.find((c) => c.id === f.custom_field_id)?.label);

  const save = () => {
    const body = { ...form, clinic_id: form.clinic_id || null, fixed_owner_id: form.assignment === "fixed" ? form.fixed_owner_id : null };
    if (id) update.mutate({ id, ...body });
    else create.mutate(body);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-2xl font-bold tracking-tight">{id ? "Edit form" : "New form"}</h2>
        <Button disabled={!form.name.trim() || create.isLoading || update.isLoading} onClick={save}>
          Save form
        </Button>
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <div className="space-y-4 lg:col-span-2">
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-base">Fields</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              {form.fields.map((f, index) => (
                <div key={f.core_key ?? f.custom_field_id} className="flex flex-wrap items-center gap-2 rounded-md border p-2">
                  <div className="flex flex-col">
                    <button type="button" onClick={() => moveField(index, -1)} aria-label="Move up">
                      <ArrowUp className="h-4 w-4" />
                    </button>
                    <button type="button" onClick={() => moveField(index, 1)} aria-label="Move down">
                      <ArrowDown className="h-4 w-4" />
                    </button>
                  </div>
                  <Input
                    className="h-8 w-44"
                    value={f.label_override ?? ""}
                    placeholder={labelOf(f)}
                    onChange={(e) => setField(index, { label_override: e.target.value || null })}
                    aria-label="Label"
                  />
                  <Input
                    className="h-8 w-40"
                    value={f.section ?? ""}
                    placeholder="Section (optional)"
                    onChange={(e) => setField(index, { section: e.target.value || null })}
                    aria-label="Section"
                  />
                  <div className="w-24">
                    <SimpleSelect
                      value={f.width}
                      onChange={(v) => setField(index, { width: v ?? "full" })}
                      options={[
                        { value: "full", label: "Full" },
                        { value: "half", label: "Half" },
                      ]}
                    />
                  </div>
                  <label className="flex items-center gap-1.5 text-xs">
                    <Switch
                      checked={f.is_required}
                      disabled={f.core_key === "full_name"}
                      onCheckedChange={(v) => setField(index, { is_required: v })}
                    />
                    Required
                  </label>
                  <Button
                    size="sm"
                    variant="ghost"
                    className="ml-auto"
                    disabled={f.core_key === "full_name"}
                    onClick={() => set({ fields: form.fields.filter((_, i) => i !== index) })}
                    aria-label="Remove field"
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              ))}
              {available.length > 0 && (
                <div className="w-64">
                  <SimpleSelect
                    value={null}
                    emptyValue={NONE}
                    emptyLabel="+ Add a field"
                    onChange={(v) => {
                      if (!v) return;
                      const [source, key] = v.split(":");
                      set({
                        fields: [
                          ...form.fields,
                          source === "core"
                            ? { source, core_key: key, is_required: false, width: "full" }
                            : { source, custom_field_id: key, is_required: false, width: "full" },
                        ],
                      });
                    }}
                    options={available}
                  />
                </div>
              )}
            </CardContent>
          </Card>

          {id && existing && <ShareCard form={existing} />}
          {id && <SubmissionsCard id={id} />}
        </div>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-base">Settings</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="space-y-1.5">
              <Label htmlFor="form-name">Name</Label>
              <Input id="form-name" value={form.name} onChange={(e) => set({ name: e.target.value })} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="form-title">Heading shown to visitors</Label>
              <Input id="form-title" value={form.settings.title ?? ""} onChange={(e) => setSettings({ title: e.target.value || undefined })} />
            </div>
            <div className="space-y-1.5">
              <Label>Pipeline</Label>
              <SimpleSelect
                value={form.pipeline_id}
                onChange={(v) => {
                  const p = pipelines.find((x) => x.id === v);
                  set({ pipeline_id: v, stage_id: p?.stages[0]?.id });
                }}
                options={pipelines.map((p) => ({ value: p.id, label: p.name }))}
              />
            </div>
            <div className="space-y-1.5">
              <Label>Stage for new leads</Label>
              <SimpleSelect
                value={form.stage_id}
                onChange={(v) => set({ stage_id: v })}
                options={(pipeline?.stages ?? []).map((s) => ({ value: s.id, label: s.name }))}
              />
            </div>
            <div className="space-y-1.5">
              <Label>Assign leads</Label>
              <SimpleSelect
                value={form.assignment}
                onChange={(v) => set({ assignment: v ?? "round_robin" })}
                options={[
                  { value: "round_robin", label: "Round robin (pipeline team)" },
                  { value: "fixed", label: "Always to one person" },
                  { value: "none", label: "Leave unassigned" },
                ]}
              />
            </div>
            {form.assignment === "fixed" && <OwnerSelect value={form.fixed_owner_id} onChange={(v) => set({ fixed_owner_id: v })} emptyLabel="Choose…" />}
            <div className="space-y-1.5">
              <Label htmlFor="form-thanks">Thank-you message</Label>
              <Textarea id="form-thanks" rows={2} value={form.settings.thank_you_message ?? ""} onChange={(e) => setSettings({ thank_you_message: e.target.value })} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="form-redirect">Redirect after submit (optional)</Label>
              <Input
                id="form-redirect"
                type="url"
                placeholder="https://"
                value={form.settings.redirect_url ?? ""}
                onChange={(e) => setSettings({ redirect_url: e.target.value || null })}
              />
            </div>
            <div className="space-y-1.5">
              <Label>Repeat enquiries</Label>
              <SimpleSelect
                value={form.settings.dedupe ?? "merge"}
                onChange={(v) => setSettings({ dedupe: v ?? "merge" })}
                options={[
                  { value: "merge", label: "Add to the existing lead" },
                  { value: "create_flagged", label: "Create a new lead, flagged as duplicate" },
                  { value: "skip", label: "Ignore" },
                ]}
              />
            </div>
            <div className="flex items-center justify-between text-sm">
              <Label htmlFor="form-live">Live</Label>
              <Switch id="form-live" checked={form.is_active} onCheckedChange={(v) => set({ is_active: v })} />
            </div>
            <div className="flex items-center justify-between text-sm">
              <Label htmlFor="form-turnstile">Cloudflare Turnstile</Label>
              <Switch
                id="form-turnstile"
                checked={!!form.settings.spam?.turnstile}
                onCheckedChange={(v) => setSettings({ spam: { ...form.settings.spam, turnstile: v } })}
              />
            </div>
            <p className="text-xs text-muted-foreground">Honeypot, minimum fill time and rate limits are always on.</p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

function ShareCard({ form }) {
  const copy = (text) => navigator.clipboard.writeText(text).then(() => toast.success("Copied."));
  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="text-base">Share</CardTitle>
      </CardHeader>
      <CardContent className="space-y-3 text-sm">
        <div className="space-y-1">
          <Label>Link</Label>
          <div className="flex gap-2">
            <Input readOnly value={form.share_url} />
            <Button size="sm" variant="outline" onClick={() => copy(form.share_url)} aria-label="Copy link">
              <Copy className="h-4 w-4" />
            </Button>
          </div>
        </div>
        <div className="space-y-1">
          <Label>Embed on your website</Label>
          <div className="flex gap-2">
            <Textarea readOnly rows={3} className="font-mono text-xs" value={form.embed_code} />
            <Button size="sm" variant="outline" onClick={() => copy(form.embed_code)} aria-label="Copy embed code">
              <Copy className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

function SubmissionsCard({ id }) {
  const { data } = useQuery({ queryKey: ["forms", id, "submissions"], queryFn: () => getFormSubmissions(id, { limit: 10 }) });
  const rows = data?.data ?? [];
  if (!rows.length) return null;
  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="text-base">Recent submissions</CardTitle>
      </CardHeader>
      <CardContent>
        <ul className="divide-y text-sm">
          {rows.map((s) => (
            <li key={s.id} className="flex items-center justify-between py-2">
              <span>{s.payload?.full_name ?? "—"}</span>
              <span className="text-xs text-muted-foreground">
                {s.status}
                {s.error ? ` (${s.error})` : ""} · {formatDateTime(s.created_at)}
              </span>
            </li>
          ))}
        </ul>
      </CardContent>
    </Card>
  );
}
