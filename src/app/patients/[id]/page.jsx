"use client";
import ImageWithFallback from "@/components/shared/image-with-fallback";
import PageContainer from "@/components/layout/page-container";
import { Skeleton } from "@/components/ui/skeleton";
import { rupee } from "@/lib/intl";
import { cn } from "@/lib/utils";
import { fetchLedgerByClinicAndPatient } from "@/services/ledger-service";
import { getPatientDetailsByPatientAndClinicId } from "@/services/patient-service";
import { fetchTreatmentVisits } from "@/services/treatment-service";
import { ClinicContext } from "@/providers/clinic-provider";
import { ExaminationContext } from "@/providers/examination-provider";
import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useContext, useState } from "react";
import VisitNotes from "@/features/treatments/components/visits/visit-notes";
import Spinner from "@/components/shared/spinner";
import { CreateDialog } from "@/features/treatments/components/visits/create-dialog";
import { Button } from "@/components/ui/button";
import {
  Activity,
  BookOpen,
  ChevronRight,
  ClipboardCheck,
  FileSignature,
  FileText,
  FolderOpen,
  Grid3x3,
  Lock,
  NotebookPen,
  Phone,
  PhoneCall,
  Plus,
  Printer,
  Stethoscope,
  Wallet,
} from "lucide-react";
import PatientProfileCard from "@/features/patients/components/profile/patient-profile-card";
import { initials } from "@/features/leads/components/design-system/entity-avatar";

// The patient's records, grouped by what the front desk or doctor is doing.
// `needsExam` sections stay locked until the comprehensive examination exists.
const SECTIONS = [
  {
    title: "Clinical",
    items: [
      { title: "Comprehensive examination", desc: "History, findings and diagnosis", icon: ClipboardCheck, url: "comprehensive-examination" },
      { title: "Dental chart", desc: "Findings tooth by tooth", icon: Grid3x3, url: "dental-chart" },
      { title: "Periodontal chart", desc: "Gum pockets, bleeding and mobility", icon: Activity, url: "periodontal-chart" },
      { title: "Treatments", desc: "Plans, visits and procedures", icon: Stethoscope, url: "treatments", needsExam: true },
      { title: "Doctor notes", desc: "Private notes for the doctor", icon: NotebookPen, url: "notes", needsExam: true },
    ],
  },
  {
    title: "Billing",
    items: [
      { title: "Payments", desc: "Collect and review payments", icon: Wallet, url: "payment", needsExam: true },
      { title: "Ledger", desc: "Every charge, payment and advance", icon: BookOpen, url: "ledgers" },
      { title: "Print summary", desc: "One page on your letterhead", icon: Printer, url: "summary" },
    ],
  },
  {
    title: "Records & follow-up",
    items: [
      { title: "Consent forms", desc: "Signed on a tablet or phone", icon: FileSignature, url: "consents" },
      { title: "Documents", desc: "X-rays, reports and uploads", icon: FolderOpen, url: "documents", needsExam: true },
      { title: "Follow-ups", desc: "Calls and recalls to make", icon: PhoneCall, url: "follow-ups" },
    ],
  },
];

export default function PatientDetailsPage({ params: { id } }) {
  const { clinic } = useContext(ClinicContext);
  const [isVisitCreateOpen, setIsVisitCreateOpen] = useState(false);
  const { data, isLoading, isError, error } = useQuery({
    queryKey: [`treatment-${id}-${clinic.id}`],
    queryFn: () => getPatientDetailsByPatientAndClinicId(id, clinic.id),
    enabled: !!id && !!clinic?.id,
  });

  const { examination, isLoading: isExaminationLoading, isFetching: isExaminationFetching } = useContext(ExaminationContext);
  // Keyed by patient and clinic so one patient's figures never show on another's page.
  const { data: ledger } = useQuery({
    queryKey: ["ledger", clinic?.id, id],
    queryFn: () => fetchLedgerByClinicAndPatient(clinic.id, id),
    enabled: !!id && !!clinic?.id,
  });

  const {
    data: visits,
    isLoading: isVisitsLoading,
    isError: isVisitsError,
  } = useQuery({
    queryKey: ["treatment-visits", id],
    queryFn: () => fetchTreatmentVisits(`patients=${id}`),
    enabled: !!id,
  });

  if (isError) return error?.message ?? "error";
  const examLoading = isExaminationLoading || isExaminationFetching;

  return (
    // plain: the page is its own cards; the spacing sits on this wrapper because
    // PageContainer puts children inside an inner box, out of reach of its className.
    <PageContainer plain>
      <div className="space-y-6">
      {isLoading ? <Skeleton className="h-44 w-full rounded-3xl" /> : <PatientHeader patient={data} credit={ledger} onCreateVisit={() => setIsVisitCreateOpen(true)} />}

      <PatientProfileCard patientId={id} />

      <div className="space-y-5">
        {SECTIONS.map((section) => (
          <section key={section.title} aria-labelledby={`sec-${section.title}`} className="space-y-2.5">
            <h2 id={`sec-${section.title}`} className="text-muted-foreground text-xs font-semibold tracking-wider uppercase">
              {section.title}
            </h2>
            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
              {section.items.map((item) =>
                examLoading ? (
                  <Skeleton key={item.url} className="h-[76px] rounded-2xl" />
                ) : (
                  <SectionTile key={item.url} item={item} locked={item.needsExam && !examination} />
                ),
              )}
            </div>
          </section>
        ))}
      </div>

      <section className="space-y-3 pt-4">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="text-xl font-semibold tracking-tight">Visits</h2>
            <p className="text-muted-foreground text-sm">Every visit recorded for this patient.</p>
          </div>
          <Button type="button" variant="outline" className="rounded-full" onClick={() => setIsVisitCreateOpen(true)}>
            <Plus /> New visit
          </Button>
        </div>
        {isVisitsLoading ? (
          <Spinner />
        ) : isVisitsError || !visits?.visits?.length ? (
          <div className="bg-card rounded-2xl border border-dashed p-10 text-center">
            <FileText className="text-muted-foreground/60 mx-auto mb-3 size-10" />
            <p className="font-medium">No visits recorded yet</p>
            <p className="text-muted-foreground mt-1 text-sm">Add the first visit to start this patient&apos;s history.</p>
          </div>
        ) : (
          <VisitNotes visits={visits.visits} isHeaderDetails />
        )}
      </section>

      </div>

      <CreateDialog isOpen={isVisitCreateOpen} setIsOpen={setIsVisitCreateOpen} patientId={id} />
    </PageContainer>
  );
}

function PatientHeader({ patient, credit, onCreateVisit }) {
  const cost = Number(patient?.cost ?? 0);
  const balance = Number(patient?.balance ?? 0);
  const paid = cost > 0 && balance <= 0;
  const phones = [patient?.mobile_number, patient?.emergency_contact].filter(Boolean);

  return (
    <section className="bg-card rounded-3xl border p-5 shadow-xs sm:p-6">
      <div className="flex flex-wrap items-center gap-5">
        {patient?.avatar ? (
          <ImageWithFallback
            src={patient.avatar}
            width={80}
            height={80}
            alt={patient?.fullname ?? "Patient"}
            className="size-20 shrink-0 rounded-2xl object-cover"
          />
        ) : (
          <div
            aria-hidden
            className="bg-primary-subtle text-primary flex size-20 shrink-0 items-center justify-center rounded-2xl text-2xl font-semibold tracking-tight"
          >
            {initials(String(patient?.fullname ?? "").replace(/[^\p{L}\s]/gu, " "))}
          </div>
        )}

        <div className="min-w-56 flex-1">
          <p className="text-muted-foreground text-xs font-medium tracking-wider uppercase">Patient</p>
          <h1 className="text-2xl font-semibold tracking-tight capitalize sm:text-3xl">{patient?.fullname}</h1>
          {phones.length > 0 && (
            <div className="text-muted-foreground mt-2 flex flex-wrap gap-x-5 gap-y-1 text-sm">
              {phones.map((ph, i) => (
                <a key={ph} href={`tel:${ph}`} className="hover:text-foreground inline-flex items-center gap-1.5 tabular-nums">
                  <Phone className="size-3.5" />
                  {ph}
                  {i === 1 && <span className="text-xs">(emergency)</span>}
                </a>
              ))}
            </div>
          )}
        </div>

        <Button type="button" className="rounded-full" onClick={onCreateVisit}>
          <Plus /> New visit
        </Button>
      </div>

      <dl className="mt-5 grid gap-3 sm:grid-cols-3">
        <Money label="Treatment cost" value={cost} />
        <Money
          label="Balance due"
          value={balance}
          status={
            paid ? (
              <span className="rounded-full bg-emerald-500/15 px-2 py-0.5 text-xs font-semibold text-emerald-700 dark:text-emerald-300">Paid in full</span>
            ) : balance > 0 ? (
              <span className="rounded-full bg-amber-500/15 px-2 py-0.5 text-xs font-semibold text-amber-700 dark:text-amber-300">Due</span>
            ) : null
          }
        />
        <Money label="Advance credit" value={Number(credit ?? 0)} hint="Paid ahead, used against later treatment" />
      </dl>
    </section>
  );
}

function Money({ label, value, status, hint }) {
  return (
    <div className="bg-muted/40 rounded-2xl border px-4 py-3">
      <dt className="text-muted-foreground flex items-center justify-between gap-2 text-sm">
        {label}
        {status}
      </dt>
      <dd className="mt-1 text-2xl font-semibold tracking-tight">{rupee.format(value)}</dd>
      {hint && <p className="text-muted-foreground mt-0.5 text-xs">{hint}</p>}
    </div>
  );
}

function SectionTile({ item, locked }) {
  const pathname = usePathname();
  const Icon = item.icon;
  const body = (
    <>
      <span
        className={cn(
          "flex size-11 shrink-0 items-center justify-center rounded-xl",
          locked ? "bg-muted text-muted-foreground" : "bg-primary-subtle text-primary",
        )}
      >
        <Icon className="size-5" aria-hidden />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block font-semibold">{item.title}</span>
        <span className="text-muted-foreground line-clamp-2 block text-sm">{locked ? "Complete the examination first" : item.desc}</span>
      </span>
      {locked ? (
        <Lock className="text-muted-foreground size-4 shrink-0" aria-hidden />
      ) : (
        <ChevronRight className="text-muted-foreground size-4 shrink-0 transition-transform group-hover:translate-x-0.5" aria-hidden />
      )}
    </>
  );
  const cls = "bg-card flex items-center gap-3 rounded-2xl border p-3.5 shadow-xs";

  if (locked) {
    return (
      <div className={cn(cls, "cursor-not-allowed opacity-70")} aria-disabled="true">
        {body}
      </div>
    );
  }
  return (
    <Link
      href={`${pathname}/${item.url}`}
      className={cn(cls, "group hover:border-primary-border hover:bg-primary-subtle/40 focus-visible:ring-ring transition-colors focus-visible:ring-2 focus-visible:outline-none")}
    >
      {body}
    </Link>
  );
}
