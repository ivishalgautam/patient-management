"use client";
import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Activity,
  ArrowLeft,
  CalendarClock,
  CheckCircle2,
  Mail,
  Megaphone,
  MessageCircle,
  Pencil,
  Phone,
  Stethoscope,
  StickyNote,
  Trash2,
  UserCheck,
  Users,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  useAddActivity,
  useAssignLead,
  useCustomFields,
  useDeleteLead,
  useLead,
  useLeadTimeline,
  useMyAccess,
  usePipeline,
  useUpdateActivity,
} from "@/hooks/use-leads-module";
import LeadWhatsappPanel from "@/features/whatsapp/components/lead-whatsapp-panel";
import LeadEmailPanel from "@/features/email/components/lead-email-panel";
import { cn } from "@/lib/utils";
import LeadFormDialog from "./lead-form-dialog";
import LeadPipelineProgress from "./lead-pipeline-progress";
import ConvertDialog from "./convert-dialog";
import {
  OwnerSelect,
  StagePill,
  TagChips,
  displayCustomValue,
  formatDateTime,
  timeAgo,
} from "./shared";
import ChannelActions from "./design-system/channel-actions";
import { initials } from "./design-system/entity-avatar";
import { DateTimePickerForm } from "@/components/ui/date-time-picker";

const ACTIVITY_LABELS = {
  note: "Note",
  call: "Call",
  whatsapp: "WhatsApp",
  email: "Email",
  meeting: "Meeting",
  follow_up: "Follow-up",
  stage_change: "Stage changed",
  assignment: "Owner changed",
  created: "Lead created",
  updated: "Lead updated",
  form_submission: "Form submission",
  integration: "Integration",
  conversion: "Converted",
};

export default function LeadDetail({ id }) {
  const router = useRouter();
  const { data: lead, isLoading, isError } = useLead(id);
  const { data: pipeline } = usePipeline(lead?.pipeline_id);
  const { data: fields = [] } = useCustomFields();
  const { data: timeline = [] } = useLeadTimeline(id);
  const assign = useAssignLead();
  const remove = useDeleteLead({ onSuccess: () => router.push("/leads") });
  const [editing, setEditing] = useState(false);
  const [converting, setConverting] = useState(false);
  const [detailTab, setDetailTab] = useState("overview");
  const [mainTab, setMainTab] = useState("activity");
  const { can } = useMyAccess();

  if (isLoading)
    return <p className="text-muted-foreground text-sm">Loading lead…</p>;
  if (isError || !lead)
    return (
      <p className="text-muted-foreground text-sm">
        This lead doesn&apos;t exist or you can&apos;t see it.
      </p>
    );

  const stage = pipeline?.stages.find((s) => s.id === lead.stage_id);
  const overdue =
    lead.next_follow_up_at && new Date(lead.next_follow_up_at) < new Date();
  const stats = [
    { label: "Win likelihood", value: stage ? `${stage.probability}%` : "—" },
    { label: "Owner", value: lead.owner_name ?? "Unassigned" },
    {
      label: "Next follow-up",
      value: lead.next_follow_up_at
        ? formatDateTime(lead.next_follow_up_at)
        : "None",
      tone: overdue ? "text-(--red)" : "",
    },
    {
      label: "In pipeline",
      value: timeAgo(lead.created_at).replace(" ago", "") || "—",
    },
  ];

  return (
    <div className="bwlead space-y-4">
      <Link
        href="/leads"
        className="text-muted-foreground hover:text-foreground inline-flex items-center gap-1 text-sm"
      >
        <ArrowLeft className="size-4" /> Leads
      </Link>

      {/* Identity hero (BW Task lead detail) */}
      <section className="flex flex-wrap items-center gap-6 rounded-3xl border border-(--line) bg-(image:--hero) p-6">
        <div
          className="relative flex size-24 shrink-0 items-center justify-center rounded-full bg-[conic-gradient(var(--accent-text)_var(--p),var(--line-2)_0)] p-1"
          style={{ "--p": `${stage?.probability ?? 0}%` }}
        >
          <div className="flex size-full items-center justify-center rounded-full bg-(--surface) text-2xl font-semibold tracking-tight text-(--accent-text)">
            {initials(lead.full_name)}
          </div>
          <span className="absolute -bottom-1.5 left-1/2 -translate-x-1/2 rounded-full border border-(--line-2) bg-(--surface) px-2.5 py-0.5 text-[11px] font-semibold whitespace-nowrap">
            {stage?.probability ?? 0}%
          </span>
        </div>

        <div className="min-w-64 flex-1">
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-[28px] font-semibold tracking-tight capitalize sm:text-[32px]">
              {lead.full_name}
            </h1>
            <StagePill name={lead.stage_name} color={lead.stage_color} />
            {lead.status === "converted" && (
              <span className="inline-flex items-center gap-1 rounded-full bg-(--wa-soft) px-2.5 py-0.5 text-xs font-semibold text-(--wa)">
                <UserCheck className="size-3.5" /> Patient
              </span>
            )}
            {lead.duplicate_of_id && (
              <Link
                href={`/leads/${lead.duplicate_of_id}`}
                className="rounded-full bg-(--amber-soft) px-2.5 py-0.5 text-xs font-semibold text-(--amber)"
              >
                Possible duplicate
              </Link>
            )}
          </div>
          <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-1.5 text-sm text-(--text-2)">
            {lead.phone && (
              <span className="inline-flex items-center gap-1.5 font-mono">
                <Phone className="size-3.5 text-(--muted-text)" /> {lead.phone}
              </span>
            )}
            {lead.email && (
              <span className="inline-flex items-center gap-1.5">
                <Mail className="size-3.5 text-(--muted-text)" /> {lead.email}
              </span>
            )}
            <span className="inline-flex items-center gap-1.5">
              <Megaphone className="size-3.5 text-(--muted-text)" />{" "}
              {lead.source}
              {lead.sub_source ? ` · ${lead.sub_source}` : ""}
            </span>
            {lead.clinic_name && (
              <span className="inline-flex items-center gap-1.5">
                <Stethoscope className="size-3.5 text-(--muted-text)" />{" "}
                {lead.clinic_name}
              </span>
            )}
          </div>
          <div className="mt-2">
            <TagChips tags={lead.tags} />
          </div>
        </div>

        <div className="flex flex-col items-end gap-3">
          <div className="flex flex-wrap items-center justify-end gap-2">
            <ChannelActions phone={lead.phone} email={lead.email} size="md" />
            <Button
              variant="outline"
              className="rounded-full"
              onClick={() => setEditing(true)}
            >
              <Pencil className="size-4" /> Edit
            </Button>
            {lead.converted_patient_id ? (
              <Button variant="outline" className="rounded-full" asChild>
                <Link href={`/patients/${lead.converted_patient_id}`}>
                  <UserCheck className="size-4" /> Open patient
                </Link>
              </Button>
            ) : (
              <Button
                className="rounded-full"
                onClick={() => setConverting(true)}
              >
                <UserCheck className="size-4" /> Convert to patient
              </Button>
            )}
            <Button
              variant="outline"
              size="icon"
              className="rounded-full"
              onClick={() =>
                window.confirm("Delete this lead?") && remove.mutate(id)
              }
              aria-label="Delete lead"
            >
              <Trash2 className="size-4" />
            </Button>
          </div>
          <dl className="flex items-stretch gap-5 rounded-2xl border border-(--line) bg-(--surface) px-4 py-3">
            {stats.map((s, i) => (
              <div key={s.label} className="flex items-stretch gap-5">
                {i > 0 && <div className="w-px bg-(--line)" aria-hidden />}
                <div className="text-right">
                  <dt className="text-[10.5px] font-semibold tracking-[0.07em] text-(--muted-text) uppercase">
                    {s.label}
                  </dt>
                  <dd
                    className={`text-[15px] font-semibold tabular-nums ${s.tone ?? ""}`}
                  >
                    {s.value}
                  </dd>
                </div>
              </div>
            ))}
          </dl>
        </div>
      </section>

      <LeadPipelineProgress lead={lead} pipeline={pipeline} />

      <div className="grid gap-4 lg:grid-cols-3">
        <div className="space-y-4">
          <Card className="rounded-2xl border-(--line) bg-(--surface) shadow-none">
            <CardHeader className="pb-0">
              <TabBar
                tabs={[
                  ["overview", "Overview"],
                  ...(fields.length ? [["fields", "Details"]] : []),
                ]}
                value={detailTab}
                onChange={setDetailTab}
              />
            </CardHeader>
            <CardContent className="space-y-2 pt-4 text-sm">
              {detailTab === "fields" ? (
                fields.map((f) => (
                  <Row
                    key={f.id}
                    label={f.label}
                    value={displayCustomValue(f, lead.custom_fields?.[f.key])}
                  />
                ))
              ) : (
                <>
                  <div className="space-y-1 pb-2">
                    <span className="text-muted-foreground">Owner</span>
                    <OwnerSelect
                      value={lead.owner_id}
                      onChange={(v) => assign.mutate({ id, ownerId: v })}
                    />
                  </div>
                  <Row label="Phone" value={lead.phone} />
                  <Row label="Email" value={lead.email} />
                  <Row label="Pipeline" value={pipeline?.name} />
                  <Row label="Clinic" value={lead.clinic_name} />
                  <Row label="Source" value={lead.source} />
                  <Row label="Sub-source" value={lead.sub_source} />
                  <Row
                    label="Created"
                    value={formatDateTime(lead.created_at)}
                  />
                  <Row
                    label="Updated"
                    value={formatDateTime(lead.updated_at)}
                  />
                  {lead.lost_reason && (
                    <Row label="Lost reason" value={lead.lost_reason} />
                  )}
                  {lead.notes && (
                    <p className="bg-muted/50 text-foreground rounded p-2 whitespace-pre-wrap">
                      {lead.notes}
                    </p>
                  )}
                </>
              )}
            </CardContent>
          </Card>
        </div>

        <div className="space-y-4 lg:col-span-2">
          <TabBar
            tabs={[
              ["activity", "Notes & activity"],
              ...(can("whatsapp.use") ? [["whatsapp", "WhatsApp"]] : []),
              ...(can("email.use", "email.manage") ? [["email", "Email"]] : []),
            ]}
            value={mainTab}
            onChange={setMainTab}
          />
          {mainTab === "whatsapp" ? (
            <LeadWhatsappPanel lead={lead} />
          ) : mainTab === "email" ? (
            <LeadEmailPanel lead={lead} />
          ) : (
            <>
              <ActivityComposer leadId={id} />
              <Timeline items={timeline} />
            </>
          )}
        </div>
      </div>

      <LeadFormDialog open={editing} onOpenChange={setEditing} lead={lead} />
      <ConvertDialog
        open={converting}
        onOpenChange={setConverting}
        lead={lead}
      />
    </div>
  );
}

function TabBar({ tabs, value, onChange }) {
  return (
    <div className="flex items-center gap-1 border-b border-(--line)">
      {tabs.map(([key, label]) => (
        <button
          key={key}
          type="button"
          onClick={() => onChange(key)}
          className={cn(
            "relative -mb-px inline-flex h-9 items-center border-b-2 px-3 text-sm font-medium transition-colors",
            value === key
              ? "border-primary text-foreground"
              : "text-muted-foreground hover:text-foreground border-transparent",
          )}
        >
          {label}
        </button>
      ))}
    </div>
  );
}

function Row({ label, value }) {
  return (
    <div className="flex justify-between gap-4">
      <span className="text-muted-foreground">{label}</span>
      <span className="text-right">{value || "—"}</span>
    </div>
  );
}

function ActivityComposer({ leadId }) {
  const add = useAddActivity();
  const [type, setType] = useState("note");
  const [body, setBody] = useState("");
  const [dueAt, setDueAt] = useState(null);
  const submit = () =>
    add.mutate(
      {
        leadId,
        type,
        body: body.trim() || null,
        ...(type === "follow_up"
          ? { due_at: new Date(dueAt).toISOString() }
          : {}),
      },
      {
        onSuccess: () => {
          setBody("");
          setDueAt(null);
        },
      },
    );
  return (
    <Card className="rounded-2xl border-(--line) bg-(--surface) shadow-none">
      <CardContent className="space-y-2 pt-4">
        <div className="flex flex-wrap gap-1">
          {["note", "call", "whatsapp", "email", "meeting", "follow_up"].map(
            (t) => (
              <Button
                key={t}
                size="sm"
                variant={type === t ? "secondary" : "ghost"}
                onClick={() => setType(t)}
              >
                {ACTIVITY_LABELS[t]}
              </Button>
            ),
          )}
        </div>
        <Textarea
          rows={2}
          placeholder={
            type === "follow_up" ? "What to follow up on" : "Add details"
          }
          value={body}
          onChange={(e) => setBody(e.target.value)}
        />
        <div className="flex items-center justify-end gap-2">
          {type === "follow_up" && (
            <div className="w-60">
              <DateTimePickerForm
                className="h-9"
                value={dueAt}
                onChange={setDueAt}
              />
            </div>
          )}
          <Button
            size="sm"
            disabled={
              add.isLoading || (type === "follow_up" ? !dueAt : !body.trim())
            }
            onClick={submit}
          >
            Add
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}

// Icon and colour per activity type (channels read differently, as in BW).
const ACTIVITY_STYLE = {
  note: { Icon: StickyNote, className: "bg-(--blue-soft) text-(--blue)" },
  call: {
    Icon: Phone,
    className: "bg-sky-500/10 text-sky-700 dark:text-sky-300",
  },
  whatsapp: { Icon: MessageCircle, className: "bg-(--wa-soft) text-(--wa)" },
  email: { Icon: Mail, className: "bg-(--violet-soft) text-(--violet)" },
  meeting: {
    Icon: Users,
    className: "bg-(--accent-soft) text-(--accent-text)",
  },
  follow_up: {
    Icon: CalendarClock,
    className: "bg-(--amber-soft) text-(--amber)",
  },
  conversion: { Icon: UserCheck, className: "bg-(--wa-soft) text-(--wa)" },
};
const SYSTEM_STYLE = {
  Icon: Activity,
  className: "bg-muted text-muted-foreground",
};

function Timeline({ items }) {
  const update = useUpdateActivity();
  if (!items.length) return null;
  return (
    <Card className="rounded-2xl border-(--line) bg-(--surface) shadow-none">
      <CardHeader className="pb-2">
        <CardTitle className="text-base">Activity</CardTitle>
      </CardHeader>
      <CardContent>
        <ol className="relative space-y-4 before:absolute before:top-2 before:bottom-2 before:left-4 before:w-px before:bg-(--line)">
          {items.map((a) => {
            const { Icon, className } = ACTIVITY_STYLE[a.type] ?? SYSTEM_STYLE;
            const pending = a.type === "follow_up" && !a.completed_at;
            return (
              <li key={a.id} className="relative flex gap-3 text-sm">
                <span
                  className={`relative z-10 flex size-8 shrink-0 items-center justify-center rounded-full ring-4 ring-(--surface) ${className}`}
                >
                  <Icon className="size-4" aria-hidden />
                </span>
                <div
                  className={`min-w-0 flex-1 rounded-xl border px-3 py-2 ${pending ? "border-amber-500/30 bg-(--amber-soft)" : "border-(--line) bg-(--surface-2)"}`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-medium">
                      {ACTIVITY_LABELS[a.type] ?? a.type}
                    </span>
                    <span className="text-xs text-(--muted-text)">
                      {formatDateTime(a.created_at)}
                      {a.created_by_name ? ` · ${a.created_by_name}` : ""}
                    </span>
                  </div>
                  {a.body && (
                    <p className="mt-0.5 whitespace-pre-wrap text-(--text-2)">
                      {a.body}
                    </p>
                  )}
                  {a.type === "updated" && a.metadata?.fields && (
                    <p className="mt-0.5 text-xs text-(--muted-text)">
                      Changed: {a.metadata.fields.join(", ")}
                    </p>
                  )}
                  {a.type === "follow_up" && (
                    <div className="mt-1.5 flex flex-wrap items-center gap-2 text-xs">
                      <span className="inline-flex items-center gap-1">
                        <CalendarClock className="size-3.5" /> Due{" "}
                        {formatDateTime(a.due_at)}
                      </span>
                      {a.completed_at ? (
                        <span className="flex items-center gap-1 text-(--wa)">
                          <CheckCircle2 className="size-3.5" /> Done
                        </span>
                      ) : (
                        <Button
                          size="sm"
                          variant="outline"
                          className="h-6 rounded-full px-2.5 text-xs"
                          onClick={() =>
                            update.mutate({ id: a.id, completed: true })
                          }
                        >
                          Mark done
                        </Button>
                      )}
                    </div>
                  )}
                </div>
              </li>
            );
          })}
        </ol>
      </CardContent>
    </Card>
  );
}
