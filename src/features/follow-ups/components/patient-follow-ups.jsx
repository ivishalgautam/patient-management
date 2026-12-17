"use client";
import { useState } from "react";
import { Check, Pencil, Plus, RotateCcw, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useCurrentClinic } from "@/hooks/use-accounts";
import { useDeleteFollowUp, useFollowUps, useUpdateFollowUp } from "@/hooks/use-follow-ups";
import FollowUpDialog from "./follow-up-dialog";

const fmt = (iso) => new Date(`${iso}T00:00:00`).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });

// A patient's follow-ups, open first.
export default function PatientFollowUps({ patientId }) {
  const { clinic } = useCurrentClinic();
  const { data = [], isLoading } = useFollowUps({ patient_id: patientId, due: "all" });
  const update = useUpdateFollowUp();
  const remove = useDeleteFollowUp();
  const [dialog, setDialog] = useState(null);
  const open = data.filter((f) => f.status === "open");
  const closed = data.filter((f) => f.status !== "open");

  return (
    <div className="space-y-4">
      <div className="flex justify-end">
        <Button onClick={() => setDialog({})} disabled={!clinic}>
          <Plus /> Add follow-up
        </Button>
      </div>
      {isLoading ? (
        <p className="text-sm text-muted-foreground">Loading…</p>
      ) : !data.length ? (
        <p className="rounded-xl border bg-card p-8 text-center text-sm text-muted-foreground">No follow-ups yet.</p>
      ) : (
        <ul className="divide-y rounded-xl border bg-card">
          {[...open, ...closed].map((f) => (
            <li key={f.id} className="flex items-center gap-4 px-4 py-3 text-sm">
              <span className="w-28 shrink-0 tabular-nums text-muted-foreground">{fmt(f.due_date)}</span>
              <div className="min-w-0 flex-1">
                <p className={f.status === "open" ? "font-medium" : "text-muted-foreground line-through"}>{f.reason}</p>
                {f.notes || f.outcome ? <p className="text-xs text-muted-foreground">{[f.notes, f.outcome].filter(Boolean).join(" · ")}</p> : null}
              </div>
              {f.status === "open" ? (
                <>
                  <Button size="icon" variant="ghost" aria-label="Edit" onClick={() => setDialog(f)}>
                    <Pencil />
                  </Button>
                  <Button size="sm" variant="outline" onClick={() => update.mutate({ id: f.id, status: "done" })}>
                    <Check /> Done
                  </Button>
                </>
              ) : (
                <>
                  <Badge variant="secondary">{f.status === "done" ? `Done${f.done_by_name ? ` · ${f.done_by_name}` : ""}` : "Cancelled"}</Badge>
                  <Button size="icon" variant="ghost" aria-label="Reopen" onClick={() => update.mutate({ id: f.id, status: "open" })}>
                    <RotateCcw />
                  </Button>
                </>
              )}
              <Button size="icon" variant="ghost" aria-label="Delete" onClick={() => remove.mutate(f.id)}>
                <Trash2 />
              </Button>
            </li>
          ))}
        </ul>
      )}
      {dialog ? (
        <FollowUpDialog open onOpenChange={() => setDialog(null)} patientId={patientId} clinicId={clinic?.id} followUp={dialog.id ? dialog : undefined} />
      ) : null}
    </div>
  );
}
