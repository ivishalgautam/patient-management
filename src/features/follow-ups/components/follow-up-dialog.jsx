"use client";
import { useState } from "react";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { cn } from "@/lib/utils";
import { daysFromNow, useCreateFollowUp, useUpdateFollowUp } from "@/hooks/use-follow-ups";

const QUICK = [
  { label: "Tomorrow", days: 1 },
  { label: "1 week", days: 7 },
  { label: "2 weeks", days: 14 },
  { label: "1 month", days: 30 },
  { label: "3 months", days: 90 },
  { label: "6 months", days: 182 },
];
const REASONS = ["Review after treatment", "Check healing", "Call about treatment plan", "Payment reminder", "6-month check-up & cleaning", "Suture removal"];

// Add (needs patientId + clinicId) or edit (followUp) a follow-up.
export default function FollowUpDialog({ open, onOpenChange, patientId, clinicId, treatmentId, followUp }) {
  const [due, setDue] = useState(followUp?.due_date ?? daysFromNow(7));
  const [reason, setReason] = useState(followUp?.reason ?? "");
  const [notes, setNotes] = useState(followUp?.notes ?? "");
  const close = () => onOpenChange(false);
  const create = useCreateFollowUp({ onSuccess: close });
  const update = useUpdateFollowUp({ onSuccess: close });
  const saving = create.isLoading || update.isLoading;

  const submit = (e) => {
    e.preventDefault();
    const data = { due_date: due, reason: reason.trim(), notes: notes.trim() || null };
    if (followUp) update.mutate({ id: followUp.id, ...data });
    else create.mutate({ ...data, patient_id: patientId, clinic_id: clinicId, treatment_id: treatmentId ?? null });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>{followUp ? "Edit follow-up" : "Add follow-up"}</DialogTitle>
        </DialogHeader>
        <form onSubmit={submit} className="space-y-4">
          <div className="space-y-2">
            <Label>When</Label>
            <div className="flex flex-wrap gap-1.5">
              {QUICK.map((q) => {
                const value = daysFromNow(q.days);
                return (
                  <button
                    key={q.label}
                    type="button"
                    onClick={() => setDue(value)}
                    className={cn("rounded-full border px-3 py-1 text-xs", due === value ? "border-primary bg-primary text-primary-foreground" : "hover:bg-muted")}
                  >
                    {q.label}
                  </button>
                );
              })}
            </div>
            <Input type="date" value={due} onChange={(e) => setDue(e.target.value)} required className="w-44" />
          </div>
          <div className="space-y-2">
            <Label htmlFor="fu-reason">What for</Label>
            <Input id="fu-reason" value={reason} onChange={(e) => setReason(e.target.value)} list="fu-reasons" required placeholder="e.g. Check healing" />
            <datalist id="fu-reasons">
              {REASONS.map((r) => (
                <option key={r} value={r} />
              ))}
            </datalist>
          </div>
          <div className="space-y-2">
            <Label htmlFor="fu-notes">Notes</Label>
            <Textarea id="fu-notes" value={notes} onChange={(e) => setNotes(e.target.value)} rows={2} />
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={close}>
              Cancel
            </Button>
            <Button type="submit" disabled={saving || !reason.trim() || !due}>
              {saving && <Loader2 className="animate-spin" />}
              Save
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
