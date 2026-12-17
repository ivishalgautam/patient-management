"use client";
import { useContext, useMemo, useState } from "react";
import Link from "next/link";
import { format } from "date-fns";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft, CheckCircle2, ClipboardList, Loader2, Printer, RotateCcw, Trash2, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import CommandMenu from "@/components/command-menu";
import useFetchServices from "@/hooks/use-fetch-services";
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
import { useAddFindings, useCreatePlan, useDeleteFinding, useDentalCatalog, useDentalChart, useUpdateFinding } from "@/hooks/use-dental-chart";
import { Tooth } from "@/features/dental-chart/components/tooth";
import { DENTITIONS, SURFACE_NAMES, TONES, findingDef, isAnterior } from "@/features/dental-chart/lib";

const today = () => format(new Date(), "yyyy-MM-dd");
const day = (iso) => (iso ? format(new Date(`${iso}T00:00:00`), "dd MMM yyyy") : "");
const VIEWS = [
  { key: "permanent", label: "Permanent" },
  { key: "primary", label: "Primary" },
  { key: "mixed", label: "Both" },
];

export default function DentalChartPage({ patientId }) {
  const { clinic } = useContext(ClinicContext);
  const patient = useQuery({
    queryKey: [`treatment-${patientId}-${clinic?.id}`],
    queryFn: () => getPatientDetailsByPatientAndClinicId(patientId, clinic.id),
    enabled: !!patientId && !!clinic?.id,
  });
  const catalog = useDentalCatalog();
  const chart = useDentalChart(patientId);

  const [view, setView] = useState(null); // null: pick from what's charted
  const [showResolved, setShowResolved] = useState(false);
  const [selected, setSelected] = useState([]);
  const [hovered, setHovered] = useState(null);

  const findings = chart.data ?? [];
  const active = findings.filter((f) => !f.resolved_on);
  const listed = showResolved ? findings : active;
  const byTooth = useMemo(() => {
    const map = new Map();
    for (const f of active) map.set(f.tooth, [...(map.get(f.tooth) ?? []), f]);
    return map;
  }, [active]);

  // Until the user picks, show the teeth that are charted: a child's chart
  // opens on primary teeth, a mixed chart on both.
  const hasPrimary = findings.some((f) => f.tooth >= 51);
  const hasPermanent = findings.some((f) => f.tooth < 51);
  const effectiveView = view ?? (hasPrimary ? (hasPermanent ? "mixed" : "primary") : "permanent");

  const toggle = (tooth) => setSelected((s) => (s.includes(tooth) ? s.filter((t) => t !== tooth) : [...s, tooth].sort((a, b) => a - b)));

  const rows =
    effectiveView === "mixed"
      ? [DENTITIONS.permanent.upper, DENTITIONS.primary.upper, DENTITIONS.primary.lower, DENTITIONS.permanent.lower]
      : [DENTITIONS[effectiveView].upper, DENTITIONS[effectiveView].lower];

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
          <h1 className="text-2xl font-semibold tracking-tight">Dental chart</h1>
          <p className="text-muted-foreground text-sm">
            {patient.data?.fullname ?? " "}
            <span className="hidden print:inline"> · printed {day(today())}</span>
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3 print:hidden">
          <div role="radiogroup" aria-label="Teeth shown" className="bg-muted inline-flex rounded-lg p-0.5">
            {VIEWS.map((v) => (
              <button
                key={v.key}
                type="button"
                role="radio"
                aria-checked={effectiveView === v.key}
                onClick={() => setView(v.key)}
                className={cn(
                  "rounded-md px-3 py-1.5 text-sm transition-colors",
                  effectiveView === v.key ? "bg-background font-medium shadow-sm" : "text-muted-foreground hover:text-foreground",
                )}
              >
                {v.label}
              </button>
            ))}
          </div>
          <Button variant="outline" onClick={() => window.print()}>
            <Printer /> Print
          </Button>
        </div>
      </header>

      <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1fr)_340px]">
        <div className="min-w-0 space-y-5">
          <section className="bg-card rounded-xl border p-4 print:border-0 print:p-0" aria-label="Odontogram">
            {chart.isLoading || catalog.isLoading ? (
              <div className="text-muted-foreground flex h-64 items-center justify-center gap-2 text-sm">
                <Loader2 className="size-4 animate-spin" /> Loading chart…
              </div>
            ) : (
              <div className="overflow-x-auto">
                <div className="mx-auto w-max space-y-1">
                  {rows.map((row, i) => (
                    <div key={i}>
                      {i === rows.length / 2 && <div className="bg-border mx-2 my-2 h-px" aria-hidden="true" />}
                      <div className="flex items-stretch justify-center">
                        {row.map((tooth, j) => (
                          <div key={tooth} className="flex">
                            {j === row.length / 2 && <div className="bg-border mx-1.5 w-px self-stretch" aria-hidden="true" />}
                            <Tooth
                              tooth={tooth}
                              findings={byTooth.get(tooth) ?? []}
                              catalog={catalog.data}
                              selected={selected.includes(tooth)}
                              highlighted={hovered === tooth}
                              onToggle={toggle}
                            />
                          </div>
                        ))}
                      </div>
                    </div>
                  ))}
                  <div className="text-muted-foreground flex justify-between px-1 pt-1 text-[11px] tracking-wide uppercase">
                    <span>Patient&apos;s right</span>
                    <span>Patient&apos;s left</span>
                  </div>
                </div>
              </div>
            )}
            <Legend catalog={catalog.data} />
          </section>

          <FindingsList
            patientId={patientId}
            findings={listed}
            catalog={catalog.data}
            showResolved={showResolved}
            setShowResolved={setShowResolved}
            resolvedCount={findings.length - active.length}
            onHover={setHovered}
          />
        </div>

        <AddFindingPanel
          patientId={patientId}
          catalog={catalog.data}
          selected={selected}
          onClear={() => setSelected([])}
          onRemove={toggle}
        />
      </div>
    </div>
  );
}

function Legend({ catalog }) {
  if (!catalog) return null;
  return (
    <ul className="text-muted-foreground mt-4 flex flex-wrap justify-center gap-x-4 gap-y-1.5 border-t pt-3 text-xs">
      {catalog.categories.map((c) => (
        <li key={c.key} className="flex items-center gap-1.5">
          <span className="size-2.5 rounded-sm" style={{ background: TONES[c.key]?.fill }} aria-hidden="true" />
          {c.label}
        </li>
      ))}
    </ul>
  );
}

function AddFindingPanel({ patientId, catalog, selected, onClear, onRemove }) {
  const [categoryKey, setCategoryKey] = useState("caries");
  const [findingKey, setFindingKey] = useState("caries");
  const [surfaces, setSurfaces] = useState([]);
  const [note, setNote] = useState("");
  const [recordedOn, setRecordedOn] = useState(today());
  const add = useAddFindings({
    onSuccess: () => {
      setSurfaces([]);
      setNote("");
      onClear();
    },
    success: "Finding added to the chart.",
  });

  const category = catalog?.categories.find((c) => c.key === categoryKey);
  const finding = category?.findings.find((f) => f.key === findingKey) ?? category?.findings[0];
  const needsSurfaces = !!finding?.surfaces;
  const anteriorOnly = selected.length > 0 && selected.every(isAnterior);

  const pickCategory = (key) => {
    setCategoryKey(key);
    setFindingKey(catalog.categories.find((c) => c.key === key)?.findings[0]?.key);
  };
  const toggleSurface = (s) => setSurfaces((cur) => (cur.includes(s) ? cur.filter((x) => x !== s) : [...cur, s]));

  const blocker = !selected.length
    ? "Select one or more teeth on the chart."
    : needsSurfaces && !surfaces.length
      ? "Pick the surfaces this applies to."
      : null;

  const submit = (e) => {
    e.preventDefault();
    if (blocker || !finding) return;
    add.mutate({
      patient_id: patientId,
      teeth: selected,
      category: categoryKey,
      finding: finding.key,
      surfaces: needsSurfaces ? surfaces : [],
      note: note.trim() || null,
      recorded_on: recordedOn || undefined,
    });
  };

  return (
    <form onSubmit={submit} className="bg-card space-y-4 rounded-xl border p-4 xl:sticky xl:top-4 print:hidden" aria-label="Add finding">
      <div className="flex items-baseline justify-between gap-2">
        <h2 className="font-semibold">Add finding</h2>
        {selected.length > 0 && (
          <button type="button" onClick={onClear} className="text-muted-foreground hover:text-foreground text-xs">
            Clear selection
          </button>
        )}
      </div>

      <div className="flex min-h-8 flex-wrap gap-1.5">
        {selected.length ? (
          selected.map((t) => (
            <span key={t} className="bg-primary/10 text-primary inline-flex items-center gap-1 rounded-md py-1 pr-1 pl-2 text-sm font-medium tabular-nums">
              {t}
              <button type="button" onClick={() => onRemove(t)} aria-label={`Remove tooth ${t}`} className="hover:bg-primary/15 rounded p-0.5">
                <X className="size-3" />
              </button>
            </span>
          ))
        ) : (
          <p className="text-muted-foreground text-sm">Click teeth on the chart to select them.</p>
        )}
      </div>

      {catalog && (
        <>
          <fieldset className="space-y-2">
            <legend className="text-sm font-medium">Type</legend>
            <div className="flex flex-wrap gap-1.5">
              {catalog.categories.map((c) => (
                <button
                  key={c.key}
                  type="button"
                  onClick={() => pickCategory(c.key)}
                  aria-pressed={categoryKey === c.key}
                  className={cn(
                    "rounded-full border px-2.5 py-1 text-xs transition-colors",
                    categoryKey === c.key ? TONES[c.key]?.chip : "text-muted-foreground hover:text-foreground hover:bg-muted",
                  )}
                >
                  {c.label}
                </button>
              ))}
            </div>
          </fieldset>

          {category?.findings.length > 1 && (
            <fieldset className="space-y-1.5">
              <legend className="text-sm font-medium">Finding</legend>
              <div className="grid gap-1">
                {category.findings.map((f) => (
                  <label
                    key={f.key}
                    className={cn(
                      "flex cursor-pointer items-center gap-2 rounded-md px-2 py-1.5 text-sm",
                      finding?.key === f.key ? "bg-muted font-medium" : "hover:bg-muted/60",
                    )}
                  >
                    <input
                      type="radio"
                      name="finding"
                      value={f.key}
                      checked={finding?.key === f.key}
                      onChange={() => setFindingKey(f.key)}
                      className="accent-primary"
                    />
                    {f.label}
                    <span className="text-muted-foreground ml-auto text-[11px] font-semibold">{f.short}</span>
                  </label>
                ))}
              </div>
            </fieldset>
          )}

          {needsSurfaces && (
            <fieldset className="space-y-1.5">
              <legend className="text-sm font-medium">Surfaces</legend>
              <div className="flex gap-1.5">
                {catalog.surfaces.map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => toggleSurface(s)}
                    aria-pressed={surfaces.includes(s)}
                    title={s === "O" && anteriorOnly ? "Incisal" : SURFACE_NAMES[s]}
                    className={cn(
                      "size-9 rounded-md border text-sm font-semibold transition-colors",
                      surfaces.includes(s) ? "border-primary bg-primary text-primary-foreground" : "hover:bg-muted",
                    )}
                  >
                    {s === "O" && anteriorOnly ? "I" : s}
                  </button>
                ))}
              </div>
              <p className="text-muted-foreground text-xs">
                {surfaces.length
                  ? surfaces.map((s) => (s === "O" && anteriorOnly ? "Incisal" : SURFACE_NAMES[s])).join(", ")
                  : "Mesial, distal, buccal, lingual, occlusal"}
              </p>
            </fieldset>
          )}

          <div className="space-y-1.5">
            <Label htmlFor="finding-date">Date</Label>
            <DatePicker id="finding-date" value={recordedOn} onChange={setRecordedOn} max={today()} />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="finding-note">Note</Label>
            <Textarea id="finding-note" value={note} onChange={(e) => setNote(e.target.value)} rows={2} placeholder="Optional" />
          </div>
        </>
      )}

      <div className="space-y-2">
        <Button type="submit" className="w-full" disabled={!!blocker || add.isLoading}>
          {add.isLoading && <Loader2 className="animate-spin" />}
          {selected.length > 1 ? `Add to ${selected.length} teeth` : "Add to chart"}
        </Button>
        {blocker && <p className="text-muted-foreground text-center text-xs">{blocker}</p>}
      </div>
    </form>
  );
}

function FindingsList({ patientId, findings, catalog, showResolved, setShowResolved, resolvedCount, onHover }) {
  const update = useUpdateFinding();
  const remove = useDeleteFinding();
  const [confirm, setConfirm] = useState(null);
  const [picked, setPicked] = useState([]);
  const [planning, setPlanning] = useState(false);
  // Only open findings that aren't in a plan yet can go into one.
  const plannable = findings.filter((f) => !f.resolved_on && !f.treatment_plan_id);
  const pickedFindings = plannable.filter((f) => picked.includes(f.id));
  const allPicked = plannable.length > 0 && pickedFindings.length === plannable.length;
  const togglePick = (id) => setPicked((p) => (p.includes(id) ? p.filter((x) => x !== id) : [...p, id]));

  return (
    <section className="bg-card rounded-xl border print:border-0" aria-label="Findings">
      <div className="flex items-center justify-between gap-3 border-b px-4 py-3">
        <h2 className="font-semibold">
          Findings <span className="text-muted-foreground font-normal tabular-nums">({findings.length})</span>
        </h2>
        <div className="flex items-center gap-4 print:hidden">
          {resolvedCount > 0 && (
            <label className="text-muted-foreground flex items-center gap-2 text-sm">
              <Switch checked={showResolved} onCheckedChange={setShowResolved} />
              Show resolved ({resolvedCount})
            </label>
          )}
          <Button size="sm" disabled={!pickedFindings.length} onClick={() => setPlanning(true)}>
            <ClipboardList />
            {pickedFindings.length ? `Add ${pickedFindings.length} to treatment plan` : "Add to treatment plan"}
          </Button>
        </div>
      </div>

      {findings.length === 0 ? (
        <p className="text-muted-foreground px-4 py-10 text-center text-sm">
          Nothing charted yet. Select teeth above, choose a finding and add it.
        </p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="text-muted-foreground text-left text-xs">
              <tr className="border-b">
                <th className="w-10 py-2 pl-4 print:hidden">
                  <Checkbox
                    checked={allPicked}
                    disabled={!plannable.length}
                    onCheckedChange={(on) => setPicked(on ? plannable.map((f) => f.id) : [])}
                    aria-label="Select all findings not yet in a plan"
                  />
                </th>
                <th className="px-4 py-2 font-medium">Tooth</th>
                <th className="px-2 py-2 font-medium">Finding</th>
                <th className="px-2 py-2 font-medium">Recorded</th>
                <th className="px-2 py-2 font-medium">Note</th>
                <th className="px-4 py-2 text-right font-medium print:hidden">
                  <span className="sr-only">Actions</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {findings.map((f) => {
                const { label, short } = findingDef(catalog, f);
                const resolved = !!f.resolved_on;
                return (
                  <tr
                    key={f.id}
                    onMouseEnter={() => onHover(f.tooth)}
                    onMouseLeave={() => onHover(null)}
                    className={cn("hover:bg-muted/40 border-b last:border-0", resolved && "text-muted-foreground")}
                  >
                    <td className="py-2.5 pl-4 print:hidden">
                      {!resolved && !f.treatment_plan_id && (
                        <Checkbox
                          checked={picked.includes(f.id)}
                          onCheckedChange={() => togglePick(f.id)}
                          aria-label={`Select ${label} on ${f.tooth}`}
                        />
                      )}
                    </td>
                    <td className="px-4 py-2.5 font-semibold tabular-nums">{f.tooth}</td>
                    <td className="px-2 py-2.5">
                      <div className="flex items-center gap-2">
                        <span className={cn("rounded-sm border px-1 text-[10px] font-semibold", TONES[f.category]?.chip)}>{short}</span>
                        <span className={cn(resolved && "line-through")}>{label}</span>
                        {f.surfaces?.length > 0 && <span className="text-muted-foreground text-xs">{f.surfaces.join("")}</span>}
                      </div>
                      {resolved && <div className="text-xs">Resolved {day(f.resolved_on)}</div>}
                      {f.treatment_plan_id && (
                        <Link
                          href={`/patients/${patientId}/treatments/details?tid=${f.treatment_id}`}
                          className="text-primary mt-0.5 inline-flex items-center gap-1 text-xs hover:underline"
                        >
                          <ClipboardList className="size-3" /> Planned · {f.service_name ?? "treatment"}
                        </Link>
                      )}
                    </td>
                    <td className="px-2 py-2.5 whitespace-nowrap">
                      {day(f.recorded_on)}
                      {f.created_by_name && <div className="text-muted-foreground text-xs">{f.created_by_name}</div>}
                    </td>
                    <td className="max-w-64 px-2 py-2.5">{f.note}</td>
                    <td className="px-4 py-2.5 print:hidden">
                      <div className="flex justify-end gap-1">
                        <Button
                          variant="ghost"
                          size="sm"
                          disabled={update.isLoading}
                          onClick={() => update.mutate({ id: f.id, resolved_on: resolved ? null : today() })}
                        >
                          {resolved ? <RotateCcw /> : <CheckCircle2 />}
                          {resolved ? "Reopen" : "Resolve"}
                        </Button>
                        <Button variant="ghost" size="icon" aria-label={`Delete ${label} on ${f.tooth}`} onClick={() => setConfirm(f)}>
                          <Trash2 />
                        </Button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      <PlanDialog
        open={planning}
        onOpenChange={setPlanning}
        findings={pickedFindings}
        catalog={catalog}
        onDone={() => setPicked([])}
      />

      <AlertDialog open={!!confirm} onOpenChange={(open) => !open && setConfirm(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete this finding?</AlertDialogTitle>
            <AlertDialogDescription>
              {confirm && `${findingDef(catalog, confirm).label} on tooth ${confirm.tooth}. `}
              Use delete only for mistakes. If the problem was treated, mark it resolved so it stays in the history.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                remove.mutate(confirm.id);
                setConfirm(null);
              }}
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </section>
  );
}

// Puts the picked findings into a treatment plan: picks the service (the
// patient's active treatment for it is reused), the cost and a note.
function PlanDialog({ open, onOpenChange, findings, catalog, onDone }) {
  const { clinic } = useContext(ClinicContext);
  const services = useFetchServices();
  const [serviceId, setServiceId] = useState("");
  const [cost, setCost] = useState("");
  const [note, setNote] = useState("");
  const create = useCreatePlan({
    onSuccess: () => {
      onOpenChange(false);
      setServiceId("");
      setCost("");
      setNote("");
      onDone();
    },
  });
  const options = (services.data ?? []).map(({ id, name }) => ({ value: id, label: name }));

  const submit = (e) => {
    e.preventDefault();
    if (!serviceId || !clinic?.id) return;
    create.mutate({
      finding_ids: findings.map((f) => f.id),
      clinic_id: clinic.id,
      service_id: serviceId,
      total_cost: Number(cost) || 0,
      note: note.trim() || null,
    });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <form onSubmit={submit} className="space-y-4">
          <DialogHeader>
            <DialogTitle>Add to treatment plan</DialogTitle>
            <DialogDescription>
              {findings.length === 1 ? "1 finding" : `${findings.length} findings`} will go into a plan under this treatment. If the
              patient already has this treatment open, the plan is added to it.
            </DialogDescription>
          </DialogHeader>
          <ul className="bg-muted/50 max-h-36 space-y-1 overflow-y-auto rounded-md p-2 text-sm">
            {findings.map((f) => (
              <li key={f.id} className="flex gap-2">
                <span className="w-6 font-semibold tabular-nums">{f.tooth}</span>
                {findingDef(catalog, f).label}
                {f.surfaces?.length > 0 && <span className="text-muted-foreground">{f.surfaces.join("")}</span>}
              </li>
            ))}
          </ul>
          <div className="space-y-1.5">
            <Label>Treatment</Label>
            <CommandMenu data={options} value={serviceId} onChange={setServiceId} placeholder="Select treatment" />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="plan-cost">Cost (₹)</Label>
            <Input id="plan-cost" type="number" min="0" step="1" inputMode="numeric" value={cost} onChange={(e) => setCost(e.target.value)} placeholder="0" />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="plan-note">Note</Label>
            <Textarea id="plan-note" rows={2} value={note} onChange={(e) => setNote(e.target.value)} placeholder="Optional" />
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={!serviceId || create.isLoading}>
              {create.isLoading && <Loader2 className="animate-spin" />}
              Create plan
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
