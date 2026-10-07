"use client";
import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { CalendarClock, CheckCircle2, Pencil, Trash2, UserCheck } from "lucide-react";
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
  useMoveLead,
  usePipeline,
  useUpdateActivity,
} from "@/hooks/use-leads-module";
import LeadFormDialog from "./lead-form-dialog";
import ConvertDialog from "./convert-dialog";
import {
  OwnerSelect,
  SimpleSelect,
  StagePill,
  TagChips,
  displayCustomValue,
  formatDateTime,
} from "./shared";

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
  const move = useMoveLead();
  const assign = useAssignLead();
  const remove = useDeleteLead({ onSuccess: () => router.push("/leads") });
  const [editing, setEditing] = useState(false);
  const [converting, setConverting] = useState(false);

  if (isLoading) return <p className="text-sm text-gray-500">Loading lead…</p>;
  if (isError || !lead) return <p className="text-sm text-gray-500">This lead doesn&apos;t exist or you can&apos;t see it.</p>;

  const changeStage = (stageId) => {
    const stage = pipeline?.stages.find((s) => s.id === stageId);
    const lostReason = stage?.stage_type === "lost" ? window.prompt("Why was this lead lost?") ?? undefined : undefined;
    move.mutate({ id, stage_id: stageId, ...(lostReason ? { lost_reason: lostReason } : {}) });
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <Link href="/leads" className="text-sm text-gray-500 hover:underline">
            ← Leads
          </Link>
          <h2 className="text-2xl font-bold tracking-tight">{lead.full_name}</h2>
          <div className="mt-1 flex flex-wrap items-center gap-2 text-sm text-gray-600">
            <StagePill name={lead.stage_name} color={lead.stage_color} />
            <span>· {lead.pipeline_name}</span>
            <span>· {lead.source}</span>
            {lead.status === "converted" && (
              <span className="rounded bg-emerald-100 px-2 py-0.5 text-xs font-medium text-emerald-800">Converted</span>
            )}
            {lead.duplicate_of_id && (
              <Link href={`/leads/${lead.duplicate_of_id}`} className="rounded bg-amber-100 px-2 py-0.5 text-xs text-amber-900">
                Possible duplicate
              </Link>
            )}
          </div>
          <div className="mt-1">
            <TagChips tags={lead.tags} />
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" size="sm" onClick={() => setEditing(true)}>
            <Pencil className="mr-1 h-4 w-4" /> Edit
          </Button>
          {lead.converted_patient_id ? (
            <Button variant="outline" size="sm" asChild>
              <Link href={`/patients/${lead.converted_patient_id}`}>
                <UserCheck className="mr-1 h-4 w-4" /> Open patient
              </Link>
            </Button>
          ) : (
            <Button size="sm" onClick={() => setConverting(true)}>
              <UserCheck className="mr-1 h-4 w-4" /> Convert to patient
            </Button>
          )}
          <Button
            variant="outline"
            size="sm"
            onClick={() => window.confirm("Delete this lead?") && remove.mutate(id)}
            aria-label="Delete lead"
          >
            <Trash2 className="h-4 w-4" />
          </Button>
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <div className="space-y-4">
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-base">Pipeline</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 text-sm">
              <div className="space-y-1">
                <span className="text-gray-500">Stage</span>
                <SimpleSelect
                  value={lead.stage_id}
                  onChange={(v) => v && changeStage(v)}
                  options={(pipeline?.stages ?? []).map((s) => ({ value: s.id, label: `${s.name} (${s.probability}%)` }))}
                />
              </div>
              <div className="space-y-1">
                <span className="text-gray-500">Owner</span>
                <OwnerSelect value={lead.owner_id} onChange={(v) => assign.mutate({ id, ownerId: v })} />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-base">Contact</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2 text-sm">
              <Row label="Phone" value={lead.phone} />
              <Row label="Email" value={lead.email} />
              <Row label="Clinic" value={lead.clinic_name} />
              <Row label="Sub-source" value={lead.sub_source} />
              <Row label="Created" value={formatDateTime(lead.created_at)} />
              {lead.lost_reason && <Row label="Lost reason" value={lead.lost_reason} />}
              {lead.notes && <p className="whitespace-pre-wrap rounded bg-gray-50 p-2 text-gray-700">{lead.notes}</p>}
            </CardContent>
          </Card>

          {fields.length > 0 && (
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-base">Details</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2 text-sm">
                {fields.map((f) => (
                  <Row key={f.id} label={f.label} value={displayCustomValue(f, lead.custom_fields?.[f.key])} />
                ))}
              </CardContent>
            </Card>
          )}
        </div>

        <div className="space-y-4 lg:col-span-2">
          <ActivityComposer leadId={id} />
          <Timeline items={timeline} />
        </div>
      </div>

      <LeadFormDialog open={editing} onOpenChange={setEditing} lead={lead} />
      <ConvertDialog open={converting} onOpenChange={setConverting} lead={lead} />
    </div>
  );
}

function Row({ label, value }) {
  return (
    <div className="flex justify-between gap-4">
      <span className="text-gray-500">{label}</span>
      <span className="text-right">{value || "—"}</span>
    </div>
  );
}

function ActivityComposer({ leadId }) {
  const add = useAddActivity();
  const [type, setType] = useState("note");
  const [body, setBody] = useState("");
  const [dueAt, setDueAt] = useState("");
  const submit = () =>
    add.mutate(
      { leadId, type, body: body.trim() || null, ...(type === "follow_up" ? { due_at: new Date(dueAt).toISOString() } : {}) },
      {
        onSuccess: () => {
          setBody("");
          setDueAt("");
        },
      },
    );
  return (
    <Card>
      <CardContent className="space-y-2 pt-4">
        <div className="flex flex-wrap gap-1">
          {["note", "call", "whatsapp", "email", "meeting", "follow_up"].map((t) => (
            <Button key={t} size="sm" variant={type === t ? "secondary" : "ghost"} onClick={() => setType(t)}>
              {ACTIVITY_LABELS[t]}
            </Button>
          ))}
        </div>
        <Textarea
          rows={2}
          placeholder={type === "follow_up" ? "What to follow up on" : "Add details"}
          value={body}
          onChange={(e) => setBody(e.target.value)}
        />
        <div className="flex items-center justify-end gap-2">
          {type === "follow_up" && (
            <Input type="datetime-local" className="h-9 w-56" value={dueAt} onChange={(e) => setDueAt(e.target.value)} aria-label="Follow-up date" />
          )}
          <Button size="sm" disabled={add.isLoading || (type === "follow_up" ? !dueAt : !body.trim())} onClick={submit}>
            Add
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}

function Timeline({ items }) {
  const update = useUpdateActivity();
  if (!items.length) return null;
  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="text-base">Timeline</CardTitle>
      </CardHeader>
      <CardContent>
        <ol className="space-y-3">
          {items.map((a) => (
            <li key={a.id} className="border-l-2 pl-3 text-sm" style={{ borderColor: a.type === "follow_up" && !a.completed_at ? "#f59e0b" : "#e5e7eb" }}>
              <div className="flex items-center justify-between gap-2">
                <span className="font-medium">{ACTIVITY_LABELS[a.type] ?? a.type}</span>
                <span className="text-xs text-gray-500">
                  {formatDateTime(a.created_at)}
                  {a.created_by_name ? ` · ${a.created_by_name}` : ""}
                </span>
              </div>
              {a.body && <p className="whitespace-pre-wrap text-gray-700">{a.body}</p>}
              {a.type === "updated" && a.metadata?.fields && (
                <p className="text-xs text-gray-500">Changed: {a.metadata.fields.join(", ")}</p>
              )}
              {a.type === "follow_up" && (
                <div className="mt-1 flex items-center gap-2 text-xs">
                  <CalendarClock className="h-3.5 w-3.5" /> Due {formatDateTime(a.due_at)}
                  {a.completed_at ? (
                    <span className="flex items-center gap-1 text-emerald-700">
                      <CheckCircle2 className="h-3.5 w-3.5" /> Done
                    </span>
                  ) : (
                    <Button size="sm" variant="outline" className="h-6 px-2 text-xs" onClick={() => update.mutate({ id: a.id, completed: true })}>
                      Mark done
                    </Button>
                  )}
                </div>
              )}
            </li>
          ))}
        </ol>
      </CardContent>
    </Card>
  );
}
