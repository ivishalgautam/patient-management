"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Check, Loader2, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { NONE, SimpleSelect } from "@/features/leads/components/shared";
import { useClinicOptions, usePipelines } from "@/hooks/use-leads-module";
import {
  useCreateEmailCampaign,
  useEmailAccounts,
  useEmailTemplates,
  useUploadEmailRecipients,
} from "@/hooks/use-email";
import { previewEmailAudience } from "@/services/email-service";
import { cn } from "@/lib/utils";
import { DatePicker } from "@/components/ui/date-picker";

const AUDIENCES = [
  {
    value: "leads",
    label: "Leads",
    hint: "Leads in a pipeline, by stage and status",
  },
  {
    value: "patients",
    label: "Patients",
    hint: "Patients of a clinic, by last visit",
  },
  { value: "upload", label: "A list", hint: "Paste or upload email addresses" },
];
const STATUSES = [
  { value: "open", label: "Open leads" },
  { value: "won", label: "Won" },
  { value: "lost", label: "Lost" },
  { value: "converted", label: "Converted to patients" },
  { value: "all", label: "All leads" },
];

// "email,name" lines (a header row is skipped) to recipients.
export function parseRecipients(text = "") {
  return text
    .split(/\r?\n/)
    .map((line) =>
      line.split(/[,;\t]/).map((c) => c.trim().replace(/^"|"$/g, "")),
    )
    .filter(([email]) => email && email.includes("@"))
    .map(([email, ...rest]) => ({
      email,
      name: rest.join(" ").trim() || null,
    }));
}

// New campaign: name, template and sender, then the audience. Saved as a
// draft; it is sent or scheduled from the campaign page.
export default function EmailCampaignBuilder({ onDone }) {
  const router = useRouter();
  const [v, setV] = useState({
    name: "",
    template_id: null,
    account_id: null,
    audience_type: "leads",
  });
  const [lead, setLead] = useState({
    pipeline_id: null,
    stage_ids: [],
    status: "open",
  });
  const [patient, setPatient] = useState({
    clinic_id: null,
    last_visit_from: "",
    last_visit_to: "",
  });
  const [list, setList] = useState("");
  const [count, setCount] = useState(null);
  const { data: templates = [] } = useEmailTemplates({ active: "true" });
  const { data: accounts = [] } = useEmailAccounts();
  const { data: pipelines = [] } = usePipelines();
  const { data: clinics = [] } = useClinicOptions();
  const upload = useUploadEmailRecipients({ silent: true });
  const create = useCreateEmailCampaign({
    onSuccess: async (res) => {
      const id = res.data.id;
      if (v.audience_type === "upload")
        await upload
          .mutateAsync({ id, recipients: parseRecipients(list), replace: true })
          .catch(() => {});
      onDone?.();
      router.push(`/email/campaigns/${id}`);
    },
  });
  const set = (patch) => setV((cur) => ({ ...cur, ...patch }));
  const pipeline = pipelines.find((p) => p.id === lead.pipeline_id);
  const parsed = v.audience_type === "upload" ? parseRecipients(list) : [];

  useEffect(() => {
    if (!lead.pipeline_id && pipelines.length)
      setLead((l) => ({ ...l, pipeline_id: pipelines[0].id }));
  }, [pipelines, lead.pipeline_id]);

  const audience = () =>
    v.audience_type === "leads"
      ? lead
      : v.audience_type === "patients"
        ? {
            clinic_id: patient.clinic_id,
            last_visit_from: patient.last_visit_from || null,
            last_visit_to: patient.last_visit_to || null,
          }
        : {};

  // Live count of who the audience reaches.
  useEffect(() => {
    if (
      v.audience_type === "upload" ||
      (v.audience_type === "leads" && !lead.pipeline_id)
    )
      return setCount(null);
    let live = true;
    const t = setTimeout(() => {
      previewEmailAudience({
        audience_type: v.audience_type,
        audience: audience(),
      })
        .then((res) => live && setCount(res.data))
        .catch(() => live && setCount(null));
    }, 300);
    return () => {
      live = false;
      clearTimeout(t);
    };
  }, [v.audience_type, lead, patient]); // eslint-disable-line react-hooks/exhaustive-deps

  const submit = (e) => {
    e.preventDefault();
    create.mutate({
      name: v.name.trim(),
      template_id: v.template_id,
      account_id: v.account_id,
      audience_type: v.audience_type,
      audience: audience(),
    });
  };
  const valid =
    v.name.trim() &&
    v.template_id &&
    (v.audience_type !== "leads" || lead.pipeline_id) &&
    (v.audience_type !== "upload" || parsed.length);
  const busy = create.isLoading || upload.isLoading;

  const readFile = (file) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => setList(String(reader.result ?? ""));
    reader.readAsText(file);
  };

  return (
    <form onSubmit={submit} className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="space-y-1.5 sm:col-span-2">
          <Label htmlFor="ecb-name">Campaign name</Label>
          <Input
            id="ecb-name"
            value={v.name}
            onChange={(e) => set({ name: e.target.value })}
            placeholder="e.g. Diwali whitening offer"
            maxLength={255}
            required
          />
        </div>
        <div className="space-y-1.5">
          <Label>Template</Label>
          <SimpleSelect
            value={v.template_id}
            onChange={(template_id) => set({ template_id })}
            placeholder="Choose a template"
            options={templates.map((t) => ({ value: t.id, label: t.name }))}
          />
          {!templates.length && (
            <p className="text-muted-foreground text-xs">
              Create an email template first.
            </p>
          )}
        </div>
        <div className="space-y-1.5">
          <Label>Send from</Label>
          <SimpleSelect
            value={v.account_id}
            onChange={(account_id) => set({ account_id })}
            emptyValue={NONE}
            emptyLabel="Default account"
            options={accounts
              .filter((a) => a.status !== "paused")
              .map((a) => ({ value: a.id, label: a.email_address }))}
          />
        </div>
      </div>

      <div className="space-y-2">
        <Label>Who gets it</Label>
        <div className="grid gap-2 sm:grid-cols-3">
          {AUDIENCES.map((a) => (
            <button
              key={a.value}
              type="button"
              onClick={() => set({ audience_type: a.value })}
              className={cn(
                "rounded-xl border p-3 text-left transition-colors",
                v.audience_type === a.value
                  ? "border-primary bg-primary/5"
                  : "hover:bg-muted/50",
              )}
            >
              <p className="flex items-center justify-between text-sm font-medium">
                {a.label}{" "}
                {v.audience_type === a.value && (
                  <Check className="text-primary size-4" />
                )}
              </p>
              <p className="text-muted-foreground text-xs">{a.hint}</p>
            </button>
          ))}
        </div>
      </div>

      {v.audience_type === "leads" && (
        <div className="bg-muted/30 space-y-3 rounded-xl border p-3">
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label>Pipeline</Label>
              <SimpleSelect
                value={lead.pipeline_id}
                onChange={(pipeline_id) =>
                  setLead({ ...lead, pipeline_id, stage_ids: [] })
                }
                options={pipelines.map((p) => ({ value: p.id, label: p.name }))}
              />
            </div>
            <div className="space-y-1.5">
              <Label>Status</Label>
              <SimpleSelect
                value={lead.status}
                onChange={(status) =>
                  setLead({ ...lead, status: status ?? "open" })
                }
                options={STATUSES}
              />
            </div>
          </div>
          {!!pipeline?.stages?.length && (
            <div className="space-y-1.5">
              <Label>Stages</Label>
              <div className="flex flex-wrap gap-1.5">
                {pipeline.stages.map((s) => {
                  const on = lead.stage_ids.includes(s.id);
                  return (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() =>
                        setLead({
                          ...lead,
                          stage_ids: on
                            ? lead.stage_ids.filter((x) => x !== s.id)
                            : [...lead.stage_ids, s.id],
                        })
                      }
                      className={cn(
                        "rounded-full border px-3 py-1 text-xs font-medium transition-colors",
                        on
                          ? "border-primary bg-primary/10 text-primary"
                          : "text-muted-foreground hover:text-foreground",
                      )}
                    >
                      {s.name}
                    </button>
                  );
                })}
              </div>
              <p className="text-muted-foreground text-xs">
                {lead.stage_ids.length
                  ? `${lead.stage_ids.length} stage(s) selected`
                  : "All stages"}
              </p>
            </div>
          )}
        </div>
      )}

      {v.audience_type === "patients" && (
        <div className="bg-muted/30 grid gap-3 rounded-xl border p-3 sm:grid-cols-3">
          <div className="space-y-1.5">
            <Label>Clinic</Label>
            <SimpleSelect
              value={patient.clinic_id}
              onChange={(clinic_id) => setPatient({ ...patient, clinic_id })}
              emptyValue={NONE}
              emptyLabel="All clinics"
              options={clinics.map((c) => ({ value: c.id, label: c.name }))}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="ecb-from">Last visit from</Label>
            <DatePicker
              id="ecb-from"
              value={patient.last_visit_from}
              max={patient.last_visit_to || undefined}
              onChange={(last_visit_from) =>
                setPatient({ ...patient, last_visit_from })
              }
              clearable
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="ecb-to">Last visit to</Label>
            <DatePicker
              id="ecb-to"
              value={patient.last_visit_to}
              min={patient.last_visit_from || undefined}
              onChange={(last_visit_to) =>
                setPatient({ ...patient, last_visit_to })
              }
              clearable
            />
          </div>
        </div>
      )}

      {v.audience_type === "upload" && (
        <div className="bg-muted/30 space-y-2 rounded-xl border p-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <Label htmlFor="ecb-list">One per line: email, name</Label>
            <Input
              type="file"
              accept=".csv,.txt"
              className="h-8 w-auto text-xs"
              onChange={(e) => readFile(e.target.files?.[0])}
            />
          </div>
          <Textarea
            id="ecb-list"
            rows={6}
            value={list}
            onChange={(e) => setList(e.target.value)}
            placeholder={
              "asha@example.com, Asha Patel\nravi@example.com, Ravi Kumar"
            }
            className="font-mono text-xs"
          />
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-2 border-t pt-4">
        <p className="text-muted-foreground flex items-center gap-1.5 text-sm">
          <Users className="size-4" />
          {v.audience_type === "upload" ? (
            `${parsed.length} address(es)`
          ) : count ? (
            <>
              <span className="text-foreground font-semibold">
                {count.count}
              </span>{" "}
              with an email address
            </>
          ) : (
            "Counting…"
          )}
        </p>
        <Button type="submit" disabled={!valid || busy}>
          {busy && <Loader2 className="size-4 animate-spin" />} Save draft
        </Button>
      </div>
    </form>
  );
}
