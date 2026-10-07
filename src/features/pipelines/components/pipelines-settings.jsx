"use client";
import { useEffect, useState } from "react";
import { ArrowDown, ArrowUp, Plus, Star, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  useAddStage,
  useArchivePipeline,
  useCreatePipeline,
  useCustomFields,
  useDeletePipeline,
  useDeleteStage,
  useOwners,
  usePipeline,
  usePipelines,
  useReorderStages,
  useSetDefaultPipeline,
  useSetPipelineMembers,
  useUpdatePipeline,
  useUpdateStage,
} from "@/hooks/use-leads-module";
import { SimpleSelect } from "@/features/leads/components/shared";
import { cn } from "@/lib/utils";

const CORE_REQUIRED = [
  ["phone", "Phone"],
  ["email", "Email"],
  ["owner_id", "Owner"],
  ["clinic_id", "Clinic"],
  ["notes", "Notes"],
  ["next_follow_up_at", "Follow-up date"],
];

export default function PipelinesSettings() {
  const { data: pipelines = [] } = usePipelines({ include_archived: true });
  const [selectedId, setSelectedId] = useState(null);
  const [newName, setNewName] = useState("");
  const create = useCreatePipeline({ onSuccess: (res) => setSelectedId(res.data.id) });

  useEffect(() => {
    if (!selectedId && pipelines.length) setSelectedId(pipelines.find((p) => p.is_default)?.id ?? pipelines[0].id);
  }, [pipelines, selectedId]);

  return (
    <div className="grid gap-4 lg:grid-cols-3">
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-base">Pipelines</CardTitle>
        </CardHeader>
        <CardContent className="space-y-1">
          {pipelines.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => setSelectedId(p.id)}
              className={cn(
                "flex w-full items-center justify-between rounded-md px-3 py-2 text-left text-sm hover:bg-muted/50",
                selectedId === p.id && "bg-muted font-medium",
                p.archived_at && "text-muted-foreground/70",
              )}
            >
              <span>{p.name}</span>
              <span className="flex items-center gap-1 text-xs">
                {p.is_default && <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" aria-label="Default" />}
                {p.archived_at && "archived"}
              </span>
            </button>
          ))}
          <div className="flex gap-2 pt-3">
            <Input className="h-9" placeholder="New pipeline name" value={newName} onChange={(e) => setNewName(e.target.value)} />
            <Button
              size="sm"
              disabled={!newName.trim() || create.isLoading}
              onClick={() => create.mutate({ name: newName.trim() }, { onSuccess: () => setNewName("") })}
            >
              <Plus className="h-4 w-4" />
            </Button>
          </div>
          <p className="pt-1 text-xs text-muted-foreground">New pipelines start with the standard dental stages.</p>
        </CardContent>
      </Card>

      <div className="lg:col-span-2">{selectedId && <PipelineEditor id={selectedId} onDeleted={() => setSelectedId(null)} />}</div>
    </div>
  );
}

function PipelineEditor({ id, onDeleted }) {
  const { data: pipeline } = usePipeline(id);
  const { data: fields = [] } = useCustomFields();
  const { data: owners = [] } = useOwners();
  const update = useUpdatePipeline();
  const setDefault = useSetDefaultPipeline();
  const archive = useArchivePipeline();
  const remove = useDeletePipeline();
  const addStage = useAddStage();
  const reorder = useReorderStages();
  const setMembers = useSetPipelineMembers();
  const [name, setName] = useState("");

  useEffect(() => setName(pipeline?.name ?? ""), [pipeline?.name]);
  if (!pipeline) return null;

  const stages = pipeline.stages;
  const memberIds = (pipeline.members ?? []).map((m) => m.user_id);
  const moveStage = (index, delta) => {
    const ids = stages.map((s) => s.id);
    const target = index + delta;
    if (target < 0 || target >= ids.length) return;
    [ids[index], ids[target]] = [ids[target], ids[index]];
    reorder.mutate({ pipelineId: id, stageIds: ids });
  };
  const requiredOptions = [...CORE_REQUIRED, ...fields.map((f) => [`cf:${f.key}`, f.label])];

  return (
    <Card>
      <CardHeader className="space-y-3 pb-2">
        <div className="flex flex-wrap items-center gap-2">
          <Input className="h-9 max-w-xs" value={name} onChange={(e) => setName(e.target.value)} aria-label="Pipeline name" />
          <Button size="sm" variant="outline" disabled={name === pipeline.name || !name.trim()} onClick={() => update.mutate({ id, name })}>
            Rename
          </Button>
          {!pipeline.is_default && !pipeline.archived_at && (
            <Button size="sm" variant="outline" onClick={() => setDefault.mutate(id)}>
              Make default
            </Button>
          )}
          {!pipeline.is_default && (
            <Button size="sm" variant="outline" onClick={() => archive.mutate({ id, archived: !pipeline.archived_at })}>
              {pipeline.archived_at ? "Restore" : "Archive"}
            </Button>
          )}
          {!pipeline.is_default && (
            <Button
              size="sm"
              variant="outline"
              onClick={() => window.confirm("Delete this pipeline? Pipelines with leads can only be archived.") && remove.mutate(id, { onSuccess: onDeleted })}
              aria-label="Delete pipeline"
            >
              <Trash2 className="h-4 w-4" />
            </Button>
          )}
        </div>
      </CardHeader>
      <CardContent className="space-y-6">
        <div className="space-y-2">
          <h3 className="text-sm font-semibold">Stages</h3>
          {stages.map((stage, index) => (
            <StageRow
              key={stage.id}
              stage={stage}
              first={index === 0}
              last={index === stages.length - 1}
              onMove={(delta) => moveStage(index, delta)}
              requiredOptions={requiredOptions}
            />
          ))}
          <Button size="sm" variant="outline" onClick={() => addStage.mutate({ pipelineId: id, name: "New stage" })}>
            <Plus className="mr-1 h-4 w-4" /> Add stage
          </Button>
        </div>

        <div className="space-y-2">
          <h3 className="text-sm font-semibold">Round-robin team</h3>
          <p className="text-xs text-muted-foreground">New leads without an owner are shared out in turn between these people.</p>
          <div className="flex flex-wrap gap-2">
            {owners.map((o) => {
              const active = memberIds.includes(o.id);
              return (
                <button
                  key={o.id}
                  type="button"
                  onClick={() =>
                    setMembers.mutate({ id, userIds: active ? memberIds.filter((m) => m !== o.id) : [...memberIds, o.id] })
                  }
                  className={cn("rounded-full border px-3 py-1 text-sm", active ? "border-primary bg-primary text-primary-foreground" : "hover:bg-muted/50")}
                >
                  {o.fullname}
                </button>
              );
            })}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

function StageRow({ stage, first, last, onMove, requiredOptions }) {
  const update = useUpdateStage();
  const remove = useDeleteStage();
  const [draft, setDraft] = useState(stage);
  useEffect(() => setDraft(stage), [stage]);
  const dirty =
    draft.name !== stage.name ||
    draft.color !== stage.color ||
    Number(draft.probability) !== stage.probability ||
    draft.stage_type !== stage.stage_type ||
    JSON.stringify(draft.required_fields) !== JSON.stringify(stage.required_fields);
  const toggleRequired = (key) =>
    setDraft((d) => ({
      ...d,
      required_fields: d.required_fields.includes(key) ? d.required_fields.filter((k) => k !== key) : [...d.required_fields, key],
    }));

  return (
    <div className="space-y-2 rounded-md border p-3">
      <div className="flex flex-wrap items-center gap-2">
        <div className="flex flex-col">
          <button type="button" disabled={first} onClick={() => onMove(-1)} className="disabled:opacity-30" aria-label="Move up">
            <ArrowUp className="h-4 w-4" />
          </button>
          <button type="button" disabled={last} onClick={() => onMove(1)} className="disabled:opacity-30" aria-label="Move down">
            <ArrowDown className="h-4 w-4" />
          </button>
        </div>
        <input
          type="color"
          value={draft.color}
          onChange={(e) => setDraft({ ...draft, color: e.target.value })}
          className="h-8 w-8 cursor-pointer rounded border"
          aria-label="Stage colour"
        />
        <Input className="h-8 w-48" value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} aria-label="Stage name" />
        <div className="w-28">
          <SimpleSelect
            value={draft.stage_type}
            onChange={(v) => setDraft({ ...draft, stage_type: v ?? "open" })}
            options={[
              { value: "open", label: "Open" },
              { value: "won", label: "Won" },
              { value: "lost", label: "Lost" },
            ]}
          />
        </div>
        <div className="flex items-center gap-1">
          <Input
            type="number"
            min={0}
            max={100}
            className="h-8 w-20"
            value={draft.probability}
            onChange={(e) => setDraft({ ...draft, probability: e.target.value })}
            aria-label="Win probability"
          />
          <span className="text-xs text-muted-foreground">%</span>
        </div>
        <span className="text-xs text-muted-foreground">{stage.lead_count} leads</span>
        <div className="ml-auto flex gap-1">
          <Button
            size="sm"
            disabled={!dirty || update.isLoading}
            onClick={() =>
              update.mutate({
                id: stage.id,
                name: draft.name,
                color: draft.color,
                probability: Number(draft.probability),
                stage_type: draft.stage_type,
                required_fields: draft.required_fields,
              })
            }
          >
            Save
          </Button>
          <Button size="sm" variant="ghost" onClick={() => remove.mutate(stage.id)} aria-label="Delete stage">
            <Trash2 className="h-4 w-4" />
          </Button>
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-1.5 pl-7 text-xs">
        <span className="text-muted-foreground">Required to enter:</span>
        {requiredOptions.map(([key, label]) => (
          <button
            type="button"
            key={key}
            onClick={() => toggleRequired(key)}
            className={cn(
              "rounded-full border px-2 py-0.5",
              draft.required_fields.includes(key) ? "border-primary bg-primary/10 text-primary" : "text-muted-foreground hover:bg-muted/50",
            )}
          >
            {label}
          </button>
        ))}
      </div>
    </div>
  );
}
