"use client";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  useClinicOptions,
  useConversionCandidates,
  useConvertLead,
} from "@/hooks/use-leads-module";
import { showPatientCredentials } from "@/lib/patient-credentials";
import { NONE, SimpleSelect } from "./shared";
import { DatePicker } from "@/components/ui/date-picker";

// Turns the lead into a patient (new or existing) and can book the first
// appointment in the same step.
export default function ConvertDialog({
  open,
  onOpenChange,
  lead,
  onConverted,
}) {
  const { data: candidates = [] } = useConversionCandidates(lead?.id, open);
  const { data: clinics = [] } = useClinicOptions();
  const [linkPatientId, setLinkPatientId] = useState(null);
  const [clinicId, setClinicId] = useState(null);
  const [mobile, setMobile] = useState("");
  const [book, setBook] = useState(false);
  const [date, setDate] = useState("");
  const [slot, setSlot] = useState("10:00");
  const convert = useConvertLead({
    onSuccess: (res) => {
      // New patients: show the generated login once. Linked patients: nothing to show.
      showPatientCredentials({
        user: { username: res.data.username },
        temporary_password: res.data.temporary_password,
      });
      onOpenChange(false);
      onConverted?.(res.data);
    },
  });

  const submit = () =>
    convert.mutate({
      id: lead.id,
      ...(linkPatientId ? { link_patient_id: linkPatientId } : {}),
      ...(clinicId ? { clinic_id: clinicId } : {}),
      ...(!linkPatientId && mobile
        ? {
            patient: {
              mobile_number: mobile.replace(/\D/g, ""),
              country_code: "91",
            },
          }
        : {}),
      ...(book && date ? { booking: { date, slot: `${slot}:00` } } : {}),
    });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>Convert to patient</DialogTitle>
          <DialogDescription>
            Creates the patient record (or links an existing one) and marks the
            lead as converted.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          {candidates.length > 0 && (
            <div className="space-y-1.5">
              <Label>A patient with this phone already exists</Label>
              <SimpleSelect
                value={linkPatientId}
                onChange={setLinkPatientId}
                emptyValue={NONE}
                emptyLabel="Register as a new patient"
                options={candidates.map((c) => ({
                  value: c.patient_id,
                  label: `${c.fullname} (@${c.username})`,
                }))}
              />
            </div>
          )}
          <div className="space-y-1.5">
            <Label>Clinic</Label>
            <SimpleSelect
              value={clinicId ?? lead?.clinic_id}
              onChange={setClinicId}
              emptyValue={NONE}
              emptyLabel="Lead's clinic / first clinic"
              options={clinics.map((c) => ({ value: c.id, label: c.name }))}
            />
          </div>
          {!linkPatientId && !lead?.phone && (
            <div className="space-y-1.5">
              <Label htmlFor="convert-mobile">Mobile number (required)</Label>
              <Input
                id="convert-mobile"
                type="tel"
                value={mobile}
                onChange={(e) => setMobile(e.target.value)}
              />
            </div>
          )}
          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={book}
              onChange={(e) => setBook(e.target.checked)}
            />
            Book the first appointment
          </label>
          {book && (
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="convert-date">Date</Label>
                <DatePicker id="convert-date" value={date} onChange={setDate} />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="convert-slot">Slot</Label>
                <Input
                  id="convert-slot"
                  type="time"
                  step={600}
                  value={slot}
                  onChange={(e) => setSlot(e.target.value)}
                />
              </div>
            </div>
          )}
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button
            disabled={convert.isLoading || (book && !date)}
            onClick={submit}
          >
            {convert.isLoading ? "Converting…" : "Convert"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
