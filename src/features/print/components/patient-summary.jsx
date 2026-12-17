"use client";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft, Printer } from "lucide-react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { useCurrentClinic } from "@/hooks/use-accounts";
import { rupee } from "@/lib/intl";
import { getPatientSummary } from "@/services/print-service";
import { frequencyLabel, dosageText } from "@/features/prescriptions/lib";
import PrintSheet, { usePrintSettings } from "./print-sheet";

const day = (iso) => (iso ? new Date(`${iso.slice(0, 10)}T00:00:00`).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" }) : "");
const ageOf = (dob) => {
  if (!dob || !/^\d{4}-\d{2}-\d{2}/.test(dob)) return null;
  const b = new Date(dob);
  const n = new Date();
  return n.getFullYear() - b.getFullYear() - (n < new Date(n.getFullYear(), b.getMonth(), b.getDate()) ? 1 : 0);
};
const STATUS = { active: "Ongoing", close: "Completed" };

// One-page clinical summary for referral letters, insurance or the patient.
export default function PatientSummary({ patientId }) {
  const router = useRouter();
  const { clinic } = useCurrentClinic();
  const settings = usePrintSettings(clinic?.id);
  const { data, isLoading } = useQuery({
    queryKey: ["patient-summary", patientId, clinic?.id],
    queryFn: () => getPatientSummary(patientId, clinic.id),
    enabled: !!clinic?.id,
    select: (r) => r.data,
  });

  if (!clinic) return <p className="text-sm text-muted-foreground">Pick a clinic in the header.</p>;
  if (isLoading || !data || !settings.data) return <p className="text-sm text-muted-foreground">Loading…</p>;
  const { patient: p, exam, findings, treatments, prescriptions, follow_ups: followUps, totals } = data;
  const age = ageOf(p.dob);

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
      <PrintSheet settings={settings.data} title="Patient summary">
        <dl className="grid grid-cols-[auto_1fr_auto_1fr] gap-x-4 gap-y-1 rounded-lg bg-neutral-50 p-3 print:bg-transparent print:p-0">
          <dt className="text-neutral-500">Patient</dt>
          <dd className="font-semibold capitalize">{p.fullname}</dd>
          <dt className="text-neutral-500">Case no.</dt>
          <dd>{p.case_number ?? "–"}</dd>
          <dt className="text-neutral-500">Age / sex</dt>
          <dd className="capitalize">{[age != null ? `${age} y` : null, p.gender].filter(Boolean).join(" · ") || "–"}</dd>
          <dt className="text-neutral-500">Mobile</dt>
          <dd>{p.mobile_number}</dd>
          {p.blood_group ? (
            <>
              <dt className="text-neutral-500">Blood group</dt>
              <dd>{p.blood_group}</dd>
            </>
          ) : null}
          <dt className="text-neutral-500">Printed</dt>
          <dd>{day(new Date().toISOString())}</dd>
        </dl>

        {p.medical_alerts?.length ? (
          <p className="mt-3 rounded border border-red-300 bg-red-50 px-3 py-1.5 font-semibold text-red-700">Medical alerts: {p.medical_alerts.join(", ")}</p>
        ) : null}

        {exam ? (
          <Block title={`Examination · ${day(exam.date)}`}>
            <Pair label="Chief complaint" value={exam.chief_complaint} />
            <Pair label="Medical history" value={exam.medical_history} />
            <Pair label="Dental history" value={exam.dental_history} />
            <Pair label="Findings" value={exam.examination} />
          </Block>
        ) : null}

        {findings.length ? (
          <Block title="Dental chart (open findings)">
            <p>
              {findings
                .map((f) => `${f.tooth}: ${f.finding.replace(/_/g, " ")}${f.surfaces?.length ? ` (${f.surfaces.join("")})` : ""}${f.note ? ` – ${f.note}` : ""}`)
                .join(";  ")}
            </p>
          </Block>
        ) : null}

        {treatments.length ? (
          <Block title="Treatments">
            <table className="w-full">
              <thead className="text-left text-[11px] uppercase tracking-wide text-neutral-500">
                <tr>
                  <th className="py-1 font-medium">Date</th>
                  <th className="py-1 font-medium">Treatment</th>
                  <th className="py-1 font-medium">Teeth</th>
                  <th className="py-1 font-medium">Status</th>
                  <th className="py-1 text-right font-medium">Cost</th>
                  <th className="py-1 text-right font-medium">Paid</th>
                </tr>
              </thead>
              <tbody>
                {treatments.map((t) => (
                  <tr key={t.id} className="border-t border-neutral-200">
                    <td className="py-1 pr-2 whitespace-nowrap">{day(t.date)}</td>
                    <td className="py-1 pr-2">{t.service}</td>
                    <td className="py-1 pr-2">{t.teeth ?? "–"}</td>
                    <td className="py-1 pr-2">{STATUS[t.status] ?? t.status}</td>
                    <td className="py-1 text-right tabular-nums">{rupee.format(t.billed)}</td>
                    <td className="py-1 text-right tabular-nums">{rupee.format(t.paid)}</td>
                  </tr>
                ))}
              </tbody>
              <tfoot className="border-t-2 border-neutral-300 font-semibold">
                <tr>
                  <td colSpan={4} className="py-1">
                    Balance due {rupee.format(totals.due)}
                  </td>
                  <td className="py-1 text-right tabular-nums">{rupee.format(totals.billed)}</td>
                  <td className="py-1 text-right tabular-nums">{rupee.format(totals.paid)}</td>
                </tr>
              </tfoot>
            </table>
          </Block>
        ) : null}

        {prescriptions.length ? (
          <Block title="Recent prescriptions">
            {prescriptions.map((pr, i) => (
              <div key={i} className="mb-1">
                <span className="text-neutral-500">{day(pr.date)}: </span>
                {pr.data.map((m) => `${m.medicine_name} ${dosageText(m.dosage)} ${frequencyLabel(m.frequency).split(" · ")[0]} × ${m.duration}d`).join("; ")}
              </div>
            ))}
          </Block>
        ) : null}

        {followUps.length ? (
          <Block title="Next steps">
            <ul className="list-disc pl-5">
              {followUps.map((f, i) => (
                <li key={i}>
                  {day(f.due_date)}: {f.reason}
                </li>
              ))}
            </ul>
          </Block>
        ) : null}
      </PrintSheet>
    </div>
  );
}

function Block({ title, children }) {
  return (
    <section className="mt-5 break-inside-avoid">
      <h2 className="mb-1.5 border-b border-neutral-200 pb-1 text-xs font-semibold uppercase tracking-wider" style={{ color: "var(--accent)" }}>
        {title}
      </h2>
      {children}
    </section>
  );
}

function Pair({ label, value }) {
  if (!value?.trim()) return null;
  return (
    <p className="mb-0.5">
      <span className="text-neutral-500">{label}: </span>
      {value}
    </p>
  );
}
