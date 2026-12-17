"use client";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft, Printer } from "lucide-react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { useCurrentClinic } from "@/hooks/use-accounts";
import { fetchPrescription } from "@/services/treatment-service";
import { getPatientSummary } from "@/services/print-service";
import { dosageText, frequencyLabel } from "@/features/prescriptions/lib";
import PrintSheet, { usePrintSettings } from "./print-sheet";

const ageOf = (dob) => (dob && /^\d{4}/.test(dob) ? new Date().getFullYear() - Number(dob.slice(0, 4)) : null);

// A prescription on the clinic's letterhead.
export default function PrescriptionPrint({ patientId, prescriptionId }) {
  const router = useRouter();
  const { clinic } = useCurrentClinic();
  const settings = usePrintSettings(clinic?.id);
  const rx = useQuery({ queryKey: [`prescription-${prescriptionId}`], queryFn: () => fetchPrescription(prescriptionId), enabled: !!prescriptionId });
  const summary = useQuery({
    queryKey: ["patient-summary", patientId, clinic?.id],
    queryFn: () => getPatientSummary(patientId, clinic.id),
    enabled: !!clinic?.id,
    select: (r) => r.data,
  });

  if (!clinic) return <p className="text-sm text-muted-foreground">Pick a clinic in the header.</p>;
  if (!rx.data || !summary.data || !settings.data) return <p className="text-sm text-muted-foreground">Loading…</p>;
  const p = summary.data.patient;
  const age = ageOf(p.dob);
  const date = new Date(rx.data.created_at ?? Date.now()).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });

  return (
    <div className="space-y-4">
      <div className="flex justify-between print:hidden">
        <Button variant="outline" onClick={() => router.back()}>
          <ArrowLeft /> Back
        </Button>
        <Button onClick={() => window.print()}>
          <Printer /> Print
        </Button>
      </div>
      <PrintSheet settings={settings.data}>
        <div className="mt-4 flex flex-wrap justify-between gap-2">
          <p>
            <span className="font-semibold capitalize">{p.fullname}</span>
            {age != null || p.gender ? <span className="capitalize text-neutral-600">{`, ${[age != null ? `${age} y` : null, p.gender].filter(Boolean).join(" ")}`}</span> : null}
            {p.case_number ? <span className="text-neutral-600"> · Case no. {p.case_number}</span> : null}
          </p>
          <p className="text-neutral-600">{date}</p>
        </div>
        {p.medical_alerts?.length ? <p className="mt-1 text-xs font-semibold text-red-700">Alerts: {p.medical_alerts.join(", ")}</p> : null}
        <p className="mt-6 font-serif text-3xl italic" style={{ color: "var(--accent)" }}>
          Rx
        </p>
        <table className="mt-2 w-full">
          <thead className="text-left text-[11px] uppercase tracking-wide text-neutral-500">
            <tr>
              <th className="w-6 py-1" />
              <th className="py-1 font-medium">Medicine</th>
              <th className="py-1 font-medium">When</th>
              <th className="py-1 font-medium">Qty</th>
              <th className="py-1 font-medium">Days</th>
            </tr>
          </thead>
          <tbody>
            {rx.data.data.map((m, i) => (
              <tr key={i} className="border-t border-neutral-200 align-top">
                <td className="py-2 text-neutral-500">{i + 1}.</td>
                <td className="py-2 pr-3">
                  <p className="font-semibold">
                    {m.medicine_name} <span className="font-normal">{dosageText(m.dosage)}</span>
                  </p>
                  {m.notes ? <p className="text-xs text-neutral-600">{m.notes}</p> : null}
                </td>
                <td className="py-2 pr-3">{frequencyLabel(m.frequency)}</td>
                <td className="py-2 pr-3">{m.tablet_amount}</td>
                <td className="py-2">{m.duration}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {summary.data.follow_ups[0] ? (
          <p className="mt-6">
            <span className="font-semibold">Review:</span>{" "}
            {new Date(`${summary.data.follow_ups[0].due_date}T00:00:00`).toLocaleDateString("en-IN", { day: "numeric", month: "long" })} · {summary.data.follow_ups[0].reason}
          </p>
        ) : null}
      </PrintSheet>
    </div>
  );
}
