"use client";
import { useContext, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { format } from "date-fns";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft, Loader2, Plus, Printer, Save, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { DatePicker } from "@/components/ui/date-picker";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { cn } from "@/lib/utils";
import { ClinicContext } from "@/providers/clinic-provider";
import { getPatientDetailsByPatientAndClinicId } from "@/services/patient-service";
import { useDeletePerioChart, usePerioCharts, useSavePerioChart } from "@/hooks/use-dental-chart";
import { LOWER, SIDES, UPPER, compact, emptySide, pdTone, sideLabel, siteOrder, summarise } from "@/features/dental-chart/perio";

const today = () => format(new Date(), "yyyy-MM-dd");
const day = (iso) => (iso ? format(new Date(`${iso}T00:00:00`), "dd MMM yyyy") : "");
const fmt = (n, digits = 1) => (n == null ? "–" : n.toFixed(digits));

export default function PerioChartPage({ patientId }) {
  const { clinic } = useContext(ClinicContext);
  const patient = useQuery({
    queryKey: [`treatment-${patientId}-${clinic?.id}`],
    queryFn: () => getPatientDetailsByPatientAndClinicId(patientId, clinic.id),
    enabled: !!patientId && !!clinic?.id,
  });
  const charts = usePerioCharts(patientId);
  const list = charts.data ?? [];

  // "new" for an unsaved exam, otherwise the id of the exam being viewed.
  const [currentId, setCurrentId] = useState(null);
  // The exam just saved, shown until the refetched list includes it.
  const [fresh, setFresh] = useState(null);
  const current = list.find((c) => c.id === currentId) ?? (fresh?.id === currentId ? fresh : null);
  useEffect(() => {
    if (!charts.isLoading && currentId === null) setCurrentId(list[0]?.id ?? "new");
  }, [charts.isLoading, currentId, list]);

  const previous = useMemo(() => {
    const idx = current ? list.findIndex((c) => c.id === current.id) : -1;
    return current ? list[idx + 1] : list[0];
  }, [current, list]);

  return (
    <div className="space-y-5">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div className="space-y-1">
          <Link
            href={`/patients/${patientId}`}
            className="text-muted-foreground hover:text-foreground inline-flex items-center gap-1 text-sm print:hidden"
          >
            <ArrowLeft className="size-4" /> Patient
          </Link>
          <h1 className="text-2xl font-semibold tracking-tight">Periodontal chart</h1>
          <p className="text-muted-foreground text-sm">{patient.data?.fullname ?? " "}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2 print:hidden">
          <Button variant="outline" onClick={() => window.print()}>
            <Printer /> Print
          </Button>
          <Button onClick={() => setCurrentId("new")} disabled={currentId === "new"}>
            <Plus /> New exam
          </Button>
        </div>
      </header>

      {list.length > 0 && (
        <nav aria-label="Exams" className="flex flex-wrap gap-1.5 print:hidden">
          {currentId === "new" && (
            <span className="border-primary bg-primary/10 text-primary rounded-full border px-3 py-1 text-sm font-medium">New exam</span>
          )}
          {list.map((c) => (
            <button
              key={c.id}
              type="button"
              onClick={() => setCurrentId(c.id)}
              aria-current={c.id === currentId ? "true" : undefined}
              className={cn(
                "rounded-full border px-3 py-1 text-sm tabular-nums transition-colors",
                c.id === currentId ? "border-primary bg-primary/10 text-primary font-medium" : "text-muted-foreground hover:bg-muted",
              )}
            >
              {day(c.exam_date)}
            </button>
          ))}
        </nav>
      )}

      {charts.isLoading || currentId === null ? (
        <div className="text-muted-foreground flex h-64 items-center justify-center gap-2 text-sm">
          <Loader2 className="size-4 animate-spin" /> Loading…
        </div>
      ) : (
        <ExamEditor
          key={currentId}
          patientId={patientId}
          chart={current}
          previous={previous}
          onSaved={(saved) => {
            setFresh(saved);
            setCurrentId(saved.id);
          }}
          onDeleted={(id) => setCurrentId(list.find((c) => c.id !== id)?.id ?? "new")}
        />
      )}
    </div>
  );
}

function ExamEditor({ patientId, chart, previous, onSaved, onDeleted }) {
  const [examDate, setExamDate] = useState(chart?.exam_date ?? today());
  const [notes, setNotes] = useState(chart?.notes ?? "");
  const [teeth, setTeeth] = useState(() => chart?.teeth ?? {});
  const [dirty, setDirty] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const save = useSavePerioChart({
    onSuccess: (res) => {
      setDirty(false);
      if (res?.data) onSaved(res.data);
    },
  });
  const remove = useDeletePerioChart({ onSuccess: (res, id) => onDeleted(id) });

  const edit = (tooth, fn) => {
    setDirty(true);
    setTeeth((all) => {
      const t = structuredClone(all[tooth] ?? {});
      fn(t);
      return { ...all, [tooth]: t };
    });
  };
  const setSite = (tooth, side, key, i, value) =>
    edit(tooth, (t) => {
      t[side] = { ...emptySide(), ...t[side] };
      t[side][key] = [...(t[side][key] ?? emptySide()[key])];
      t[side][key][i] = value;
    });

  const summary = summarise(teeth);
  const before = previous ? summarise(previous.teeth) : null;

  const submit = () =>
    save.mutate({
      id: chart?.id,
      ...(chart ? {} : { patient_id: patientId }),
      exam_date: examDate,
      notes: notes.trim() || null,
      teeth: compact(teeth),
    });

  return (
    <div className="space-y-5">
      <Summary summary={summary} before={before} beforeDate={previous?.exam_date} />

      <section className="bg-card space-y-6 rounded-xl border p-4 print:border-0 print:p-0" aria-label="Periodontal readings">
        <Legend />
        <Arch teeth={teeth} row={UPPER} upper edit={edit} setSite={setSite} />
        <div className="bg-border h-px" aria-hidden="true" />
        <Arch teeth={teeth} row={LOWER} upper={false} edit={edit} setSite={setSite} />
      </section>

      <section className="bg-card grid gap-4 rounded-xl border p-4 md:grid-cols-[220px_1fr] print:border-0 print:p-0">
        <div className="space-y-1.5">
          <Label htmlFor="exam-date">Exam date</Label>
          <DatePicker
            id="exam-date"
            value={examDate}
            onChange={(v) => {
              setExamDate(v);
              setDirty(true);
            }}
            max={today()}
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="exam-notes">Notes</Label>
          <Textarea
            id="exam-notes"
            rows={2}
            value={notes}
            onChange={(e) => {
              setNotes(e.target.value);
              setDirty(true);
            }}
            placeholder="Diagnosis, home-care advice, recall interval"
          />
        </div>
        <div className="flex flex-wrap items-center justify-between gap-3 md:col-span-2 print:hidden">
          <p className="text-muted-foreground text-xs">
            {chart?.created_by_name ? `Recorded by ${chart.created_by_name}. ` : ""}
            Probing depth and gingival margin in mm; recession as a negative margin.
          </p>
          <div className="flex gap-2">
            {chart && (
              <Button variant="ghost" onClick={() => setConfirmDelete(true)}>
                <Trash2 /> Delete exam
              </Button>
            )}
            <Button onClick={submit} disabled={save.isLoading || (!!chart && !dirty)}>
              {save.isLoading ? <Loader2 className="animate-spin" /> : <Save />}
              {chart ? "Save changes" : "Save exam"}
            </Button>
          </div>
        </div>
      </section>

      <AlertDialog open={confirmDelete} onOpenChange={setConfirmDelete}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete this exam?</AlertDialogTitle>
            <AlertDialogDescription>The periodontal exam of {day(chart?.exam_date)} and all its readings will be removed.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={() => remove.mutate(chart.id)}>Delete</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

function Summary({ summary, before, beforeDate }) {
  const items = [
    { label: "Mean probing depth", value: fmt(summary.meanPd), unit: "mm", prev: before?.meanPd, lowerIsBetter: true },
    { label: "Sites 4 mm or deeper", value: summary.deep4, prev: before?.deep4, lowerIsBetter: true },
    { label: "Sites 6 mm or deeper", value: summary.deep6, prev: before?.deep6, lowerIsBetter: true },
    { label: "Bleeding on probing", value: fmt(summary.bopPct, 0), unit: "%", prev: before?.bopPct, lowerIsBetter: true },
    { label: "Plaque", value: fmt(summary.plaquePct, 0), unit: "%", prev: before?.plaquePct, lowerIsBetter: true },
  ];
  return (
    <section aria-label="Summary" className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
      {items.map((it) => {
        const now = it.value === "–" ? null : Number(it.value);
        const delta = before && now != null && it.prev != null ? now - it.prev : null;
        const better = delta != null && (it.lowerIsBetter ? delta < 0 : delta > 0);
        return (
          <div key={it.label} className="bg-card rounded-xl border px-4 py-3">
            <div className="text-muted-foreground text-xs">{it.label}</div>
            <div className="mt-1 text-xl font-semibold tabular-nums">
              {it.value}
              {it.unit && it.value !== "–" && <span className="text-muted-foreground ml-0.5 text-sm font-normal">{it.unit}</span>}
            </div>
            {delta != null && Math.abs(delta) > 0.05 && (
              <div className={cn("text-xs tabular-nums", better ? "text-emerald-600 dark:text-emerald-400" : "text-red-600 dark:text-red-400")}>
                {delta > 0 ? "+" : ""}
                {Number.isInteger(delta) ? delta : delta.toFixed(1)} since {day(beforeDate)}
              </div>
            )}
          </div>
        );
      })}
    </section>
  );
}

function Legend() {
  return (
    <div className="text-muted-foreground flex flex-wrap gap-x-5 gap-y-1 text-xs">
      <span>
        PD <b className="text-amber-600 dark:text-amber-400">4–5</b> / <b className="text-red-600 dark:text-red-400">6+</b> mm
      </span>
      <span className="flex items-center gap-1.5">
        <span className="size-2.5 rounded-full bg-red-500" /> Bleeding
      </span>
      <span className="flex items-center gap-1.5">
        <span className="size-2.5 rounded-full bg-sky-500" /> Plaque
      </span>
      <span>Mob = mobility 0–3 · Fur = furcation 0–3</span>
    </div>
  );
}

const ROW_LABEL = "text-muted-foreground sticky left-0 z-10 bg-card pr-2 text-left text-[11px] font-medium whitespace-nowrap";

function Arch({ teeth, row, upper, edit, setSite }) {
  // Upper arch reads buccal then palatal from the crowns outward; lower mirrors it.
  const sides = upper ? SIDES : [...SIDES].reverse();
  return (
    <div className="overflow-x-auto">
      <table className="mx-auto border-separate border-spacing-x-0.5 border-spacing-y-1">
        <thead>
          <tr>
            <th className={ROW_LABEL}>{upper ? "Upper" : "Lower"}</th>
            {row.map((tooth, i) => (
              <th
                key={tooth}
                scope="col"
                className={cn("text-center text-xs font-semibold tabular-nums", i === 8 && "border-border border-l-2 pl-1")}
              >
                {tooth}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          <ToothRow label="Missing / implant" row={row} teeth={teeth}>
            {(tooth, t) => (
              <div className="flex justify-center gap-0.5">
                <Toggle on={t.missing} label={`Tooth ${tooth} missing`} onClick={() => edit(tooth, (x) => (x.missing = !x.missing))}>
                  M
                </Toggle>
                <Toggle on={t.implant} label={`Tooth ${tooth} implant`} onClick={() => edit(tooth, (x) => (x.implant = !x.implant))}>
                  I
                </Toggle>
              </div>
            )}
          </ToothRow>
          <ToothRow label="Mob" row={row} teeth={teeth}>
            {(tooth, t) => <Grade value={t.mobility} label={`Tooth ${tooth} mobility`} onChange={(v) => edit(tooth, (x) => (x.mobility = v))} />}
          </ToothRow>
          <ToothRow label="Fur" row={row} teeth={teeth}>
            {(tooth, t) => <Grade value={t.furcation} label={`Tooth ${tooth} furcation`} onChange={(v) => edit(tooth, (x) => (x.furcation = v))} />}
          </ToothRow>
          {sides.map((side) => (
            <SideRows key={side} side={side} upper={upper} row={row} teeth={teeth} setSite={setSite} />
          ))}
        </tbody>
      </table>
    </div>
  );
}

function ToothRow({ label, row, teeth, children, className }) {
  return (
    <tr className={className}>
      <th scope="row" className={ROW_LABEL}>
        {label}
      </th>
      {row.map((tooth, i) => {
        const t = teeth[tooth] ?? {};
        return (
          <td key={tooth} className={cn("text-center", i === 8 && "border-border border-l-2 pl-1", t.missing && "opacity-30")}>
            {children(tooth, t)}
          </td>
        );
      })}
    </tr>
  );
}

function SideRows({ side, upper, row, teeth, setSite }) {
  const name = sideLabel(side, upper);
  const numberCell = (key, min, max) => (tooth, t) => (
    <div className="flex justify-center gap-px">
      {siteOrder(tooth).map((i) => {
        const v = t[side]?.[key]?.[i] ?? null;
        return (
          <input
            key={i}
            inputMode="numeric"
            aria-label={`Tooth ${tooth} ${name} ${["distal", "mid", "mesial"][i]} ${key === "pd" ? "probing depth" : "gingival margin"}`}
            disabled={t.missing}
            value={v ?? ""}
            onChange={(e) => {
              const raw = e.target.value.trim();
              if (raw === "" || raw === "-") return setSite(tooth, side, key, i, null);
              const n = Number.parseInt(raw, 10);
              if (Number.isNaN(n)) return;
              setSite(tooth, side, key, i, Math.max(min, Math.min(max, n)));
            }}
            className={cn(
              "border-input bg-background focus:ring-ring h-6 w-[22px] !rounded-[4px] border !px-0 text-center text-xs tabular-nums outline-none focus:ring-1",
              key === "pd" && pdTone(v),
            )}
          />
        );
      })}
    </div>
  );
  const dotCell = (key, tone) => (tooth, t) => (
    <div className="flex justify-center gap-0.5">
      {siteOrder(tooth).map((i) => {
        const on = !!t[side]?.[key]?.[i];
        return (
          <button
            key={i}
            type="button"
            disabled={t.missing}
            aria-pressed={on}
            aria-label={`Tooth ${tooth} ${name} ${["distal", "mid", "mesial"][i]} ${key === "bop" ? "bleeding" : "plaque"}`}
            onClick={() => setSite(tooth, side, key, i, !on)}
            className={cn("hover:bg-muted flex size-[22px] items-center justify-center rounded-sm")}
          >
            <span className={cn("size-2.5 rounded-full border", on ? tone : "border-muted-foreground/40")} />
          </button>
        );
      })}
    </div>
  );

  return (
    <>
      <tr>
        <th colSpan={row.length + 1} className="text-foreground pt-3 text-left text-xs font-semibold tracking-wide uppercase">
          {name}
        </th>
      </tr>
      <ToothRow label="GM" row={row} teeth={teeth}>
        {numberCell("gm", -10, 10)}
      </ToothRow>
      <ToothRow label="PD" row={row} teeth={teeth}>
        {numberCell("pd", 0, 15)}
      </ToothRow>
      <ToothRow label="Bleeding" row={row} teeth={teeth}>
        {dotCell("bop", "border-red-500 bg-red-500")}
      </ToothRow>
      <ToothRow label="Plaque" row={row} teeth={teeth}>
        {dotCell("plaque", "border-sky-500 bg-sky-500")}
      </ToothRow>
    </>
  );
}

function Toggle({ on, label, onClick, children }) {
  return (
    <button
      type="button"
      aria-pressed={!!on}
      aria-label={label}
      onClick={onClick}
      className={cn(
        "h-6 w-[22px] rounded-[4px] border text-[11px] font-semibold transition-colors",
        on ? "border-foreground bg-foreground text-background" : "text-muted-foreground hover:bg-muted",
      )}
    >
      {children}
    </button>
  );
}

// 0-3 grade: click cycles blank -> 0 -> 1 -> 2 -> 3 -> blank.
function Grade({ value, label, onChange }) {
  const next = value == null ? 0 : value >= 3 ? null : value + 1;
  return (
    <button
      type="button"
      aria-label={`${label}: ${value ?? "not recorded"}`}
      onClick={() => onChange(next)}
      className={cn(
        "border-input h-6 w-[68px] rounded-[4px] border text-xs tabular-nums",
        value > 0 ? "border-amber-500/50 bg-amber-500/10 font-semibold text-amber-700 dark:text-amber-300" : "hover:bg-muted",
      )}
    >
      {value ?? "–"}
    </button>
  );
}
