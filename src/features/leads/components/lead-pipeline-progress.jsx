"use client";
import { useEffect, useState } from "react";
import { Check, CheckCheck, Loader2, Trophy, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useMoveLead } from "@/hooks/use-leads-module";
import { cn } from "@/lib/utils";
import { SimpleSelect } from "./shared";

const OTHER = "__other__";

function accent(type) {
  if (type === "won") return { solid: "var(--wa)", soft: "var(--wa-soft)" };
  if (type === "lost") return { solid: "var(--red)", soft: "var(--red-soft)" };
  return { solid: "var(--accent-text)", soft: "var(--accent-soft)" };
}

// "Pipeline Progress" (BW Task's lead pipeline): pick a stage card, then
// confirm with "Mark as current" / "Mark as won" / "Mark as lost". Lost asks
// for one of the pipeline's lost reasons.
export default function LeadPipelineProgress({ lead, pipeline }) {
  const stages = pipeline?.stages ?? [];
  const [selectedId, setSelectedId] = useState(lead.stage_id);
  const [lostOpen, setLostOpen] = useState(false);
  const move = useMoveLead();
  useEffect(() => setSelectedId(lead.stage_id), [lead.stage_id]);

  const currentIndex = stages.findIndex((s) => s.id === lead.stage_id);
  const current = stages[currentIndex];
  const selected = stages.find((s) => s.id === selectedId);
  const actionLabel = selected?.stage_type === "won" ? "Mark as won" : selected?.stage_type === "lost" ? "Mark as lost" : "Mark as current";
  const disabled = move.isLoading || !selected || selected.id === lead.stage_id;
  const act = accent(selected?.stage_type);

  const commit = (lostReason) =>
    move.mutate(
      { id: lead.id, stage_id: selectedId, ...(lostReason ? { lost_reason: lostReason } : {}) },
      { onSuccess: () => setLostOpen(false), onError: () => setSelectedId(lead.stage_id) },
    );

  return (
    <section className="rounded-[20px] border border-(--line) bg-(--surface) p-4 shadow-xs">
      <div className="mb-3 flex flex-wrap items-center gap-3">
        <p className="text-[11px] font-semibold tracking-[0.08em] text-(--muted-text) uppercase">Pipeline progress</p>
        {selected && (
          <span className="rounded-full bg-(--accent-soft) px-2.5 py-0.5 text-[13px] font-semibold text-(--accent-text)">
            {selected.name} · {selected.probability}%
          </span>
        )}
        {pipeline && <span className="text-xs text-(--muted-text)">{pipeline.name}</span>}
        <div className="flex-1" />
        <button
          type="button"
          disabled={disabled}
          onClick={() => (selected.stage_type === "lost" ? setLostOpen(true) : commit())}
          className={cn(
            "flex shrink-0 items-center gap-1.5 rounded-[11px] border px-3.5 py-2 text-[13.5px] font-semibold whitespace-nowrap transition",
            disabled ? "cursor-not-allowed border-(--line-2) bg-(--surface-2) text-(--text-2) opacity-40" : "text-white shadow-sm hover:brightness-110",
          )}
          style={disabled ? undefined : { background: act.solid, borderColor: act.solid }}
        >
          {move.isLoading ? <Loader2 className="size-3.5 animate-spin" /> : <CheckCheck className="size-4" />}
          {actionLabel}
        </button>
      </div>

      {current?.stage_type === "won" && (
        <p className="mb-3 rounded-xl bg-(--wa-soft) px-3 py-2 text-sm text-(--wa)">This lead is won. Convert them to a patient to book treatment.</p>
      )}
      {current?.stage_type === "lost" && (
        <p className="mb-3 rounded-xl bg-(--red-soft) px-3 py-2 text-sm text-(--red)">
          Lost{lead.lost_reason ? `: ${lead.lost_reason}` : ""}. Pick another stage to reopen.
        </p>
      )}

      <div className="no-scrollbar flex gap-1.5 overflow-x-auto px-1 pb-1">
        {stages.map((stage, index) => {
          const isCurrent = stage.id === lead.stage_id;
          const isSelected = stage.id === selectedId;
          const completed = currentIndex >= 0 && index < currentIndex && stage.stage_type === "open";
          const a = accent(stage.stage_type);
          const active = completed || isCurrent;
          const Icon = stage.stage_type === "won" ? Trophy : stage.stage_type === "lost" ? X : Check;
          return (
            <button
              key={stage.id}
              type="button"
              title={stage.name}
              onClick={() => setSelectedId(stage.id)}
              aria-pressed={isSelected}
              className="min-w-33 flex-1 rounded-[14px] border p-3.5 text-left transition-all"
              style={{
                background: isSelected ? a.soft : "var(--surface-2)",
                borderColor: isSelected ? a.solid : "var(--line)",
              }}
            >
              <div className="flex items-center gap-2">
                <span
                  className="flex size-5.5 shrink-0 items-center justify-center rounded-full text-[11.5px] font-bold"
                  style={{ background: active ? a.solid : "var(--line-2)", color: active ? "#fff" : "var(--muted-text)" }}
                >
                  {active ? <Icon className="size-3.5" /> : index + 1}
                </span>
                <span
                  className="truncate text-[13px] font-semibold"
                  style={{ color: isSelected ? a.solid : active ? "var(--text)" : "var(--muted-text)" }}
                >
                  {stage.name}
                </span>
              </div>
              <div className="mt-2 flex items-baseline gap-1.5">
                <span className="text-[16px] font-semibold tabular-nums" style={{ color: isSelected ? a.solid : "var(--text)" }}>
                  {stage.probability}%
                </span>
                {isCurrent && <span className="text-[11px] text-(--muted-text)">current</span>}
              </div>
              <div className="mt-2.5 h-1 rounded-full bg-(--line-2)">
                <div className="h-full rounded-full transition-all" style={{ width: active ? "100%" : "0%", background: active ? a.solid : "transparent" }} />
              </div>
            </button>
          );
        })}
      </div>

      <LostReasonDialog
        open={lostOpen}
        onOpenChange={setLostOpen}
        reasons={pipeline?.lost_reasons ?? []}
        pending={move.isLoading}
        onSubmit={commit}
      />
    </section>
  );
}

function LostReasonDialog({ open, onOpenChange, reasons, pending, onSubmit }) {
  const [reason, setReason] = useState(null);
  const [other, setOther] = useState("");
  useEffect(() => {
    if (open) {
      setReason(null);
      setOther("");
    }
  }, [open]);
  const value = reason === OTHER ? other.trim() : reason;
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Mark as lost</DialogTitle>
          <DialogDescription>Why was this lead lost? It helps spot patterns later.</DialogDescription>
        </DialogHeader>
        <div className="space-y-3">
          <div className="space-y-1.5">
            <Label>Reason</Label>
            <SimpleSelect
              value={reason}
              onChange={setReason}
              emptyLabel="Choose a reason"
              options={[...reasons.map((r) => ({ value: r, label: r })), { value: OTHER, label: "Other…" }]}
            />
          </div>
          {reason === OTHER && <Input value={other} onChange={(e) => setOther(e.target.value)} placeholder="Describe the reason" autoFocus />}
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button variant="destructive" disabled={!value || pending} onClick={() => onSubmit(value)}>
            {pending && <Loader2 className="size-4 animate-spin" />} Mark as lost
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
