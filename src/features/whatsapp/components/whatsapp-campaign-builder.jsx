"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Check, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { usePipelines } from "@/hooks/use-leads-module";
import { useCreateWhatsappCampaign, useWhatsappTemplates } from "@/hooks/use-whatsapp";
import { SimpleSelect } from "@/features/leads/components/shared";
import { countBodyVariables } from "@/lib/whatsapp-template";
import { cn } from "@/lib/utils";
import WhatsappPhonePreview from "./whatsapp-phone-preview";

const STEPS = ["Details", "Template", "Audience"];
const STATUSES = [
  { value: "open", label: "Open leads" },
  { value: "won", label: "Won" },
  { value: "lost", label: "Lost" },
  { value: "converted", label: "Converted to patients" },
  { value: "all", label: "All leads" },
];

// Three-step campaign builder (BW Task's campaign form): name, template with
// a value for each body variable, then which pipeline's leads receive it.
export default function WhatsappCampaignBuilder({ onDone }) {
  const router = useRouter();
  const [step, setStep] = useState(0);
  const [name, setName] = useState("");
  const [templateId, setTemplateId] = useState(null);
  const [mapping, setMapping] = useState([]);
  const [pipelineId, setPipelineId] = useState(null);
  const [stageIds, setStageIds] = useState([]);
  const [status, setStatus] = useState("open");
  const { data: templates = [] } = useWhatsappTemplates({ status: "APPROVED" });
  const { data: pipelines = [] } = usePipelines();
  const create = useCreateWhatsappCampaign({
    onSuccess: (res) => {
      onDone?.();
      router.push(`/whatsapp/campaigns/${res.data.id}`);
    },
  });
  const template = templates.find((t) => t.id === templateId);
  const pipeline = pipelines.find((p) => p.id === pipelineId);
  const variableCount = template ? countBodyVariables(template.components) : 0;

  useEffect(() => {
    setMapping(Array.from({ length: variableCount }, (_, i) => (i === 0 ? { source: "recipient_name" } : { source: "static", value: "" })));
  }, [templateId, variableCount]);
  useEffect(() => {
    if (!pipelineId && pipelines.length) setPipelineId(pipelines[0].id);
  }, [pipelines, pipelineId]);

  const mappingOk = mapping.every((m) => m.source === "recipient_name" || m.value?.trim());
  const canNext = [name.trim().length > 0, !!template && mappingOk, !!pipelineId][step];
  const updateSlot = (i, patch) => setMapping((cur) => cur.map((m, j) => (j === i ? { ...m, ...patch } : m)));
  const submit = () =>
    create.mutate({
      name: name.trim(),
      template_id: templateId,
      variable_mapping: mapping,
      audience_filter: { pipeline_id: pipelineId, stage_ids: stageIds, status },
    });

  return (
    <div className="space-y-5">
      <ol className="flex items-center gap-2">
        {STEPS.map((label, i) => (
          <li key={label} className="flex flex-1 items-center gap-2">
            <span
              className={cn(
                "flex size-7 shrink-0 items-center justify-center rounded-full border text-xs font-semibold",
                i < step ? "bg-primary text-primary-foreground border-primary" : i === step ? "border-primary text-primary" : "text-muted-foreground",
              )}
            >
              {i < step ? <Check className="size-3.5" /> : i + 1}
            </span>
            <span className={cn("text-sm", i === step ? "font-medium" : "text-muted-foreground")}>{label}</span>
            {i < STEPS.length - 1 && <span className="bg-border h-px flex-1" />}
          </li>
        ))}
      </ol>

      <div className="grid gap-5 md:grid-cols-[1fr_250px]">
        <div className="min-h-64 space-y-4">
          {step === 0 && (
            <div className="space-y-1.5">
              <Label htmlFor="cmp-name">Campaign name</Label>
              <Input id="cmp-name" value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. October check-up reminder" autoFocus />
              <p className="text-muted-foreground text-xs">Only your team sees this name.</p>
            </div>
          )}

          {step === 1 && (
            <>
              <div className="space-y-1.5">
                <Label>Approved template</Label>
                <SimpleSelect
                  value={templateId}
                  onChange={setTemplateId}
                  emptyLabel="Choose a template"
                  options={templates.map((t) => ({ value: t.id, label: `${t.name} (${t.category.toLowerCase()})` }))}
                />
                {!templates.length && <p className="text-muted-foreground text-xs">No approved templates yet. Create one under Templates.</p>}
              </div>
              {mapping.length > 0 && (
                <div className="bg-muted/40 space-y-3 rounded-xl border p-3">
                  <p className="text-sm font-medium">Variables</p>
                  {mapping.map((slot, i) => (
                    <div key={i} className="grid items-center gap-2 sm:grid-cols-[60px_180px_1fr]">
                      <span className="bg-background rounded border px-2 py-1.5 text-center font-mono text-xs">{`{{${i + 1}}}`}</span>
                      <SimpleSelect
                        value={slot.source}
                        onChange={(source) => updateSlot(i, { source: source ?? "static" })}
                        options={[
                          { value: "recipient_name", label: "Recipient's name" },
                          { value: "static", label: "Fixed text" },
                        ]}
                      />
                      {slot.source === "static" ? (
                        <Input value={slot.value ?? ""} onChange={(e) => updateSlot(i, { value: e.target.value })} placeholder="Same text for everyone" />
                      ) : (
                        <span className="text-muted-foreground text-xs">Each lead&apos;s name</span>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </>
          )}

          {step === 2 && (
            <>
              <div className="space-y-1.5">
                <Label>Pipeline</Label>
                <SimpleSelect
                  value={pipelineId}
                  onChange={(id) => {
                    setPipelineId(id);
                    setStageIds([]);
                  }}
                  options={pipelines.map((p) => ({ value: p.id, label: p.name }))}
                />
              </div>
              <div className="space-y-1.5">
                <Label>Stages</Label>
                <div className="flex flex-wrap gap-1.5">
                  {(pipeline?.stages ?? []).map((s) => {
                    const on = stageIds.includes(s.id);
                    return (
                      <button
                        key={s.id}
                        type="button"
                        onClick={() => setStageIds((cur) => (on ? cur.filter((x) => x !== s.id) : [...cur, s.id]))}
                        className={cn(
                          "rounded-full border px-3 py-1 text-xs font-medium",
                          on ? "border-primary bg-primary/10 text-primary" : "text-muted-foreground hover:text-foreground",
                        )}
                      >
                        {s.name} <span className="opacity-60">{s.lead_count}</span>
                      </button>
                    );
                  })}
                </div>
                <p className="text-muted-foreground text-xs">{stageIds.length ? `${stageIds.length} stage(s) selected` : "All stages"}</p>
              </div>
              <div className="space-y-1.5">
                <Label>Lead status</Label>
                <SimpleSelect value={status} onChange={(s) => setStatus(s ?? "open")} options={STATUSES} />
              </div>
              <p className="text-muted-foreground text-xs">Only leads with a phone number are included. Each number gets the message once.</p>
            </>
          )}
        </div>
        <div>
          <p className="text-muted-foreground mb-2 text-center text-xs font-medium">Preview</p>
          <WhatsappPhonePreview components={template?.components ?? []} />
        </div>
      </div>

      <div className="flex justify-between border-t pt-4">
        <Button variant="outline" disabled={step === 0} onClick={() => setStep(step - 1)}>
          Back
        </Button>
        {step < STEPS.length - 1 ? (
          <Button disabled={!canNext} onClick={() => setStep(step + 1)}>
            Next
          </Button>
        ) : (
          <Button disabled={!canNext || create.isLoading} onClick={submit}>
            {create.isLoading && <Loader2 className="size-4 animate-spin" />} Create draft
          </Button>
        )}
      </div>
    </div>
  );
}
