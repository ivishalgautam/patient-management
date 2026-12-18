"use client";
import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import { DndContext, KeyboardSensor, PointerSensor, closestCenter, useSensor, useSensors } from "@dnd-kit/core";
import { SortableContext, arrayMove, sortableKeyboardCoordinates, useSortable, verticalListSortingStrategy } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { ArrowLeft, ChevronDown, ChevronUp, GripVertical, Loader2, Lock, Plus, Trash2, X } from "lucide-react";
import { toast } from "@/lib/toast";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { errorMessage, leadKeys, useCustomFields, useOwners, usePipeline, useSetPipelineMembers } from "@/hooks/use-leads-module";
import * as api from "@/services/leads-module-service";
import { cn } from "@/lib/utils";

const CORE_REQUIRED = [
  ["phone", "Phone"],
  ["email", "Email"],
  ["owner_id", "Owner"],
  ["clinic_id", "Clinic"],
  ["notes", "Notes"],
  ["next_follow_up_at", "Follow-up date"],
];
const DEFAULT_STAGES = [
  { name: "New enquiry", color: "#3b82f6", probability: 10, stage_type: "open" },
  { name: "Contacted", color: "#8b5cf6", probability: 25, stage_type: "open" },
  { name: "Consultation booked", color: "#f59e0b", probability: 50, stage_type: "open" },
  { name: "Treatment plan shared", color: "#14b8a6", probability: 75, stage_type: "open" },
  { name: "Won", color: "#16a34a", probability: 100, stage_type: "won" },
  { name: "Lost", color: "#dc2626", probability: 0, stage_type: "lost" },
];
const DEFAULT_LOST_REASONS = ["Too expensive", "Chose another clinic", "Not reachable", "Not interested", "Timing not right"];

let tempId = 0;
const withKey = (s) => ({ required_fields: [], ...s, key: s.id ?? `new-${++tempId}` });
const locked = (s) => s.stage_type !== "open";
// Open stages first in their order, then won/lost locked at the end.
const normalize = (stages) => [...stages.filter((s) => !locked(s)), ...stages.filter(locked)];

// Create / edit a pipeline (BW Task's pipeline form): sortable stages with
// Won/Lost pinned last, lost reasons and the round-robin team.
export default function PipelineForm({ id }) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const isEdit = !!id;
  const { data: pipeline, isLoading } = usePipeline(id);
  const { data: fields = [] } = useCustomFields();
  const [name, setName] = useState("");
  const [stages, setStages] = useState(() => (isEdit ? [] : DEFAULT_STAGES.map(withKey)));
  const [reasons, setReasons] = useState(isEdit ? [] : DEFAULT_LOST_REASONS);
  const [newReason, setNewReason] = useState("");
  const [saving, setSaving] = useState(false);
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 4 } }), useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }));

  useEffect(() => {
    if (!pipeline) return;
    setName(pipeline.name);
    setStages(normalize(pipeline.stages.map(withKey)));
    setReasons(pipeline.lost_reasons ?? []);
  }, [pipeline]);

  const requiredOptions = useMemo(() => [...CORE_REQUIRED, ...fields.map((f) => [`cf:${f.key}`, f.label])], [fields]);
  const update = (key, patch) => setStages((cur) => cur.map((s) => (s.key === key ? { ...s, ...patch } : s)));
  const addStage = () =>
    setStages((cur) => {
      const open = cur.filter((s) => !locked(s));
      return [...open, withKey({ name: "", color: "#64748b", probability: 50, stage_type: "open" }), ...cur.filter(locked)];
    });
  const removeStage = (stage) => {
    if (stage.lead_count) return toast.error(`Move the ${stage.lead_count} lead(s) out of "${stage.name}" first.`);
    setStages((cur) => cur.filter((s) => s.key !== stage.key));
  };
  const onDragEnd = ({ active, over }) => {
    if (!over || active.id === over.id) return;
    setStages((cur) => {
      const from = cur.findIndex((s) => s.key === active.id);
      const to = cur.findIndex((s) => s.key === over.id);
      if (locked(cur[from]) || locked(cur[to])) return cur;
      return arrayMove(cur, from, to);
    });
  };
  const addReason = () => {
    const r = newReason.trim();
    if (r && !reasons.includes(r)) setReasons([...reasons, r]);
    setNewReason("");
  };

  const payload = (s) => ({
    name: s.name.trim(),
    color: s.color,
    probability: Number(s.probability),
    stage_type: s.stage_type,
    required_fields: s.required_fields,
  });
  const invalid = !name.trim() || !stages.length || stages.some((s) => !s.name.trim()) || !stages.some((s) => s.stage_type === "open");

  const save = async () => {
    setSaving(true);
    try {
      if (!isEdit) {
        const res = await api.createPipeline({ name: name.trim(), stages: stages.map(payload), lost_reasons: reasons });
        toast.success("Pipeline created.");
        queryClient.invalidateQueries(leadKeys.pipelines);
        router.push(`/pipelines/${res.data.id}`);
        return;
      }
      await api.updatePipeline(id, { name: name.trim(), lost_reasons: reasons });
      const keep = new Set(stages.filter((s) => s.id).map((s) => s.id));
      for (const old of pipeline.stages) if (!keep.has(old.id)) await api.deleteStage(old.id);
      const ids = [];
      for (const s of stages) {
        if (s.id) {
          const before = pipeline.stages.find((o) => o.id === s.id);
          if (JSON.stringify(payload(s)) !== JSON.stringify(payload(before))) await api.updateStage(s.id, payload(s));
          ids.push(s.id);
        } else {
          const res = await api.addStage(id, payload(s));
          ids.push(res.data.id);
        }
      }
      await api.reorderStages(id, ids);
      toast.success("Pipeline saved.");
    } catch (error) {
      toast.error(errorMessage(error));
    } finally {
      queryClient.invalidateQueries(leadKeys.pipelines);
      setSaving(false);
    }
  };

  if (isEdit && isLoading) return <p className="text-muted-foreground text-sm">Loading pipeline…</p>;
  if (isEdit && !pipeline) return <p className="text-muted-foreground text-sm">Pipeline not found.</p>;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1">
          <Link href="/pipelines" className="text-muted-foreground hover:text-foreground inline-flex items-center gap-1 text-xs">
            <ArrowLeft className="size-3.5" /> Pipelines
          </Link>
          <h2 className="text-3xl font-bold tracking-tight">{isEdit ? "Edit pipeline" : "New pipeline"}</h2>
        </div>
        <Button disabled={invalid || saving} onClick={save}>
          {saving && <Loader2 className="size-4 animate-spin" />} {isEdit ? "Save changes" : "Create pipeline"}
        </Button>
      </div>

      <div className="grid gap-5 lg:grid-cols-[1fr_340px]">
        <div className="space-y-5">
          <section className="bg-card space-y-1.5 rounded-2xl border p-5 shadow-xs">
            <Label htmlFor="pl-name">Pipeline name</Label>
            <Input id="pl-name" value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Implants" className="max-w-md" />
          </section>

          <section className="bg-card space-y-3 rounded-2xl border p-5 shadow-xs">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h3 className="font-semibold">Stages</h3>
                <p className="text-muted-foreground text-xs">Drag to reorder. Won and Lost always stay last.</p>
              </div>
              <Button variant="outline" size="sm" onClick={addStage}>
                <Plus className="size-4" /> Add stage
              </Button>
            </div>
            <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={onDragEnd}>
              <SortableContext items={stages.map((s) => s.key)} strategy={verticalListSortingStrategy}>
                <div className="space-y-2">
                  {stages.map((stage, index) => (
                    <StageRow
                      key={stage.key}
                      index={index}
                      stage={stage}
                      requiredOptions={requiredOptions}
                      onChange={(patch) => update(stage.key, patch)}
                      onRemove={() => removeStage(stage)}
                    />
                  ))}
                </div>
              </SortableContext>
            </DndContext>
          </section>
        </div>

        <div className="space-y-5">
          <section className="bg-card space-y-3 rounded-2xl border p-5 shadow-xs">
            <div>
              <h3 className="font-semibold">Lost reasons</h3>
              <p className="text-muted-foreground text-xs">Offered when a lead is marked as lost.</p>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {reasons.map((r) => (
                <span key={r} className="bg-muted inline-flex items-center gap-1 rounded-full border py-0.5 pr-1 pl-2.5 text-xs">
                  {r}
                  <button type="button" onClick={() => setReasons(reasons.filter((x) => x !== r))} className="hover:bg-background rounded-full p-0.5" aria-label={`Remove ${r}`}>
                    <X className="size-3" />
                  </button>
                </span>
              ))}
              {!reasons.length && <span className="text-muted-foreground text-xs">No reasons — staff type one in.</span>}
            </div>
            <div className="flex gap-2">
              <Input
                value={newReason}
                onChange={(e) => setNewReason(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && (e.preventDefault(), addReason())}
                placeholder="Add a reason"
                maxLength={120}
              />
              <Button variant="outline" size="icon" onClick={addReason} disabled={!newReason.trim()} aria-label="Add reason">
                <Plus className="size-4" />
              </Button>
            </div>
          </section>
          {isEdit && <TeamSection pipeline={pipeline} />}
        </div>
      </div>
    </div>
  );
}

function StageRow({ stage, index, requiredOptions, onChange, onRemove }) {
  const isLocked = locked(stage);
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: stage.key, disabled: isLocked });
  const [open, setOpen] = useState(false);
  const toggleRequired = (key) =>
    onChange({ required_fields: stage.required_fields.includes(key) ? stage.required_fields.filter((k) => k !== key) : [...stage.required_fields, key] });

  return (
    <div
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition }}
      className={cn("bg-background rounded-xl border", isDragging && "relative z-10 shadow-lg", isLocked && "bg-muted/40")}
    >
      <div className="flex flex-wrap items-center gap-2 p-2.5">
        {isLocked ? (
          <span className="text-muted-foreground flex size-7 items-center justify-center" title="Won and Lost stay last">
            <Lock className="size-3.5" />
          </span>
        ) : (
          <button type="button" className="text-muted-foreground hover:text-foreground flex size-7 cursor-grab items-center justify-center" aria-label="Drag to reorder" {...attributes} {...listeners}>
            <GripVertical className="size-4" />
          </button>
        )}
        <span className="text-muted-foreground w-5 text-xs tabular-nums">{index + 1}</span>
        <input type="color" value={stage.color} onChange={(e) => onChange({ color: e.target.value })} className="size-8 cursor-pointer rounded border" aria-label="Stage colour" />
        <Input className="h-8 min-w-40 flex-1" value={stage.name} onChange={(e) => onChange({ name: e.target.value })} placeholder="Stage name" aria-label="Stage name" />
        <div className="flex items-center gap-1">
          <Input
            type="number"
            min={0}
            max={100}
            className="h-8 w-18"
            value={stage.probability}
            onChange={(e) => onChange({ probability: e.target.value })}
            aria-label="Win likelihood"
          />
          <span className="text-muted-foreground text-xs">%</span>
        </div>
        {isLocked && (
          <span className={cn("rounded-full px-2 py-0.5 text-[11px] font-medium capitalize", stage.stage_type === "won" ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300" : "bg-red-500/10 text-red-700 dark:text-red-300")}>
            {stage.stage_type}
          </span>
        )}
        {stage.lead_count > 0 && <span className="text-muted-foreground text-xs">{stage.lead_count} leads</span>}
        <div className="ml-auto flex items-center">
          <Button variant="ghost" size="icon" className="size-8" onClick={() => setOpen((o) => !o)} aria-label="Required fields" title="Required fields">
            {open ? <ChevronUp className="size-4" /> : <ChevronDown className="size-4" />}
          </Button>
          {!isLocked && (
            <Button variant="ghost" size="icon" className="size-8" onClick={onRemove} aria-label="Delete stage">
              <Trash2 className="size-4" />
            </Button>
          )}
        </div>
      </div>
      {open && (
        <div className="flex flex-wrap items-center gap-1.5 border-t px-3 py-2 text-xs">
          <span className="text-muted-foreground">Required to enter:</span>
          {requiredOptions.map(([key, label]) => (
            <button
              type="button"
              key={key}
              onClick={() => toggleRequired(key)}
              className={cn(
                "rounded-full border px-2 py-0.5",
                stage.required_fields.includes(key) ? "border-primary bg-primary/10 text-primary" : "text-muted-foreground hover:bg-muted/50",
              )}
            >
              {label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

function TeamSection({ pipeline }) {
  const { data: owners = [] } = useOwners();
  const setMembers = useSetPipelineMembers();
  const memberIds = (pipeline.members ?? []).map((m) => m.user_id);
  return (
    <section className="bg-card space-y-3 rounded-2xl border p-5 shadow-xs">
      <div>
        <h3 className="font-semibold">Round-robin team</h3>
        <p className="text-muted-foreground text-xs">New leads without an owner are shared out in turn between these people.</p>
      </div>
      <div className="flex flex-wrap gap-2">
        {owners.map((o) => {
          const active = memberIds.includes(o.id);
          return (
            <button
              key={o.id}
              type="button"
              onClick={() => setMembers.mutate({ id: pipeline.id, userIds: active ? memberIds.filter((m) => m !== o.id) : [...memberIds, o.id] })}
              className={cn("rounded-full border px-3 py-1 text-sm", active ? "border-primary bg-primary text-primary-foreground" : "hover:bg-muted/50")}
            >
              {o.fullname}
            </button>
          );
        })}
      </div>
    </section>
  );
}
