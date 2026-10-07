"use client";
import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Download } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import {
  useCancelLeadImport,
  useClinicOptions,
  useCustomFields,
  useDryRunLeadImport,
  useLeadImport,
  useLeadImportRows,
  usePipelines,
  useStartLeadImport,
} from "@/hooks/use-leads-module";
import { leadImportErrorsUrl } from "@/services/leads-module-service";
import { SimpleSelect, formatDateTime } from "@/features/leads/components/shared";
import { ImportStatus, ROW_OUTCOME } from "./import-status";

const CORE_TARGETS = [
  ["ignore", "Don't import"],
  ["full_name", "Full name"],
  ["first_name", "First name"],
  ["last_name", "Last name"],
  ["phone", "Phone"],
  ["email", "Email"],
  ["notes", "Notes"],
];

const DEDUPE = [
  { value: "skip", label: "Skip the row" },
  { value: "merge", label: "Add it to the existing open lead" },
  { value: "create_flagged", label: "Create a new lead, flagged as duplicate" },
];

export default function LeadImportDetail({ id }) {
  const { data: imp, isLoading, isError } = useLeadImport(id);
  if (isLoading) return <p className="text-sm text-muted-foreground">Loading import…</p>;
  if (isError || !imp) return <p className="text-sm text-muted-foreground">This import doesn&apos;t exist.</p>;

  return (
    <div className="space-y-4">
      <div>
        <Link href="/settings/lead-imports" className="text-sm text-muted-foreground hover:underline">
          ← Imports
        </Link>
        <div className="flex flex-wrap items-center gap-3">
          <h2 className="text-2xl font-bold tracking-tight">{imp.source_name}</h2>
          <ImportStatus status={imp.status} />
        </div>
        <p className="text-sm text-muted-foreground">
          {imp.total_rows} rows · uploaded {formatDateTime(imp.created_at)}
        </p>
      </div>
      {imp.status === "draft" ? <DraftStep imp={imp} /> : <ResultStep imp={imp} />}
    </div>
  );
}

function DraftStep({ imp }) {
  const { data: pipelines = [] } = usePipelines();
  const { data: fields = [] } = useCustomFields();
  const { data: clinics = [] } = useClinicOptions();
  const [settings, setSettings] = useState(null);
  const [result, setResult] = useState(null);
  const dryRun = useDryRunLeadImport({ onSuccess: (res) => setResult(res.data) });
  const start = useStartLeadImport();
  const cancel = useCancelLeadImport();

  useEffect(() => {
    if (settings || !pipelines.length) return;
    const pipeline = pipelines.find((p) => p.id === imp.pipeline_id) ?? pipelines.find((p) => p.is_default) ?? pipelines[0];
    setSettings({
      mapping: Object.keys(imp.mapping ?? {}).length ? imp.mapping : imp.suggested_mapping ?? {},
      pipeline_id: pipeline?.id,
      stage_id: imp.stage_id ?? pipeline?.stages[0]?.id,
      clinic_id: imp.clinic_id ?? null,
      dedupe_policy: imp.dedupe_policy ?? "skip",
      assignment: imp.assignment ?? "round_robin",
      lead_source: imp.lead_source ?? "Import",
    });
  }, [pipelines, imp, settings]);

  const targets = useMemo(
    () => [...CORE_TARGETS, ...fields.map((f) => [`cf:${f.key}`, f.label])].map(([value, label]) => ({ value, label })),
    [fields],
  );
  if (!settings) return <p className="text-sm text-muted-foreground">Loading…</p>;

  const pipeline = pipelines.find((p) => p.id === settings.pipeline_id);
  const update = (patch) => {
    setSettings({ ...settings, ...patch });
    setResult(null); // settings changed: the dry run is stale
  };
  const mapped = Object.values(settings.mapping);
  const hasContact = mapped.includes("phone") || mapped.includes("email");
  const body = { id: imp.id, ...settings, lead_source: settings.lead_source?.trim() || "Import" };
  const willCreate = result ? result.summary.created + result.summary.flagged + result.summary.merged : 0;

  return (
    <>
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-base">1. Match the columns</CardTitle>
        </CardHeader>
        <CardContent className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-48">Column</TableHead>
                <TableHead className="w-56">Import as</TableHead>
                <TableHead>Examples</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {imp.headers.map((header) => (
                <TableRow key={header}>
                  <TableCell className="font-medium">{header}</TableCell>
                  <TableCell>
                    <SimpleSelect
                      value={settings.mapping[header] ?? "ignore"}
                      onChange={(v) => update({ mapping: { ...settings.mapping, [header]: v ?? "ignore" } })}
                      options={targets}
                    />
                  </TableCell>
                  <TableCell className="max-w-md truncate text-xs text-muted-foreground">
                    {imp.sample
                      .map((row) => row?.[header])
                      .filter(Boolean)
                      .slice(0, 3)
                      .join(" · ") || "—"}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
          {!hasContact && <p className="mt-2 text-sm text-amber-700 dark:text-amber-300">Match a column to Phone or Email.</p>}
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-base">2. Where the leads go</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-3 text-sm md:grid-cols-3">
          <div className="space-y-1">
            <Label>Pipeline</Label>
            <SimpleSelect
              value={settings.pipeline_id}
              onChange={(v) => update({ pipeline_id: v, stage_id: pipelines.find((p) => p.id === v)?.stages[0]?.id })}
              options={pipelines.map((p) => ({ value: p.id, label: p.name }))}
            />
          </div>
          <div className="space-y-1">
            <Label>Stage</Label>
            <SimpleSelect
              value={settings.stage_id}
              onChange={(v) => update({ stage_id: v })}
              options={(pipeline?.stages ?? []).map((s) => ({ value: s.id, label: s.name }))}
            />
          </div>
          <div className="space-y-1">
            <Label>Clinic</Label>
            <SimpleSelect
              value={settings.clinic_id}
              onChange={(v) => update({ clinic_id: v })}
              emptyLabel="Practice-wide"
              options={clinics.map((c) => ({ value: c.id, label: c.name }))}
            />
          </div>
          <div className="space-y-1">
            <Label>If the phone or email already exists</Label>
            <SimpleSelect value={settings.dedupe_policy} onChange={(v) => update({ dedupe_policy: v ?? "skip" })} options={DEDUPE} />
          </div>
          <div className="space-y-1">
            <Label>Owner</Label>
            <SimpleSelect
              value={settings.assignment}
              onChange={(v) => update({ assignment: v ?? "round_robin" })}
              options={[
                { value: "round_robin", label: "Share out (round robin)" },
                { value: "none", label: "Leave unassigned" },
              ]}
            />
          </div>
          <div className="space-y-1">
            <Label htmlFor="lead-source">Lead source</Label>
            <Input id="lead-source" value={settings.lead_source} onChange={(e) => update({ lead_source: e.target.value })} className="h-9" />
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-base">3. Check, then import</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3 text-sm">
          <p className="text-muted-foreground">The check runs every row through the same rules as the import, without creating anything.</p>
          {result && <DryRunResult result={result} />}
          <div className="flex flex-wrap justify-between gap-2">
            <Button variant="ghost" onClick={() => cancel.mutate(imp.id)} disabled={cancel.isLoading}>
              Discard
            </Button>
            <div className="flex gap-2">
              <Button variant="outline" disabled={!hasContact || dryRun.isLoading} onClick={() => dryRun.mutate(body)}>
                {dryRun.isLoading ? "Checking…" : result ? "Check again" : "Check rows"}
              </Button>
              <Button disabled={!result || willCreate === 0 || start.isLoading} onClick={() => start.mutate(body)}>
                {result ? `Import ${willCreate} lead${willCreate === 1 ? "" : "s"}` : "Import"}
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>
    </>
  );
}

function SummaryGrid({ summary }) {
  const items = [
    ["New leads", (summary.created ?? 0) + (summary.flagged ?? 0), "text-emerald-700 dark:text-emerald-300"],
    ["Added to existing", summary.merged ?? 0, "text-blue-700 dark:text-blue-300"],
    ["Skipped", summary.skipped ?? 0, "text-foreground"],
    ["Problems", summary.error ?? 0, "text-red-700 dark:text-red-300"],
  ];
  return (
    <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
      {items.map(([label, value, className]) => (
        <div key={label} className="rounded-md border p-3">
          <div className={`text-2xl font-semibold tabular-nums ${className}`}>{value}</div>
          <div className="text-xs text-muted-foreground">{label}</div>
        </div>
      ))}
    </div>
  );
}

function DryRunResult({ result }) {
  const problems = result.rows.filter((r) => r.outcome === "error" || r.message);
  return (
    <div className="space-y-3">
      <SummaryGrid summary={result.summary} />
      {result.summary.flagged > 0 && (
        <p className="text-xs text-muted-foreground">{result.summary.flagged} of the new leads will be flagged as possible duplicates.</p>
      )}
      {problems.length > 0 && (
        <div className="max-h-72 overflow-y-auto rounded-md border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-16">Row</TableHead>
                <TableHead>Lead</TableHead>
                <TableHead>Note</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {problems.map((r) => (
                <TableRow key={r.row_number}>
                  <TableCell className="tabular-nums">{r.row_number}</TableCell>
                  <TableCell className="text-xs">{r.lead ? [r.lead.full_name, r.lead.phone, r.lead.email].filter(Boolean).join(" · ") : "—"}</TableCell>
                  <TableCell className={`text-xs ${r.outcome === "error" ? "text-red-700 dark:text-red-300" : "text-amber-700 dark:text-amber-300"}`}>{r.message}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}
    </div>
  );
}

function ResultStep({ imp }) {
  const [status, setStatus] = useState("error");
  const { data: res } = useLeadImportRows(imp.id, { status, limit: 100 }, imp.status);
  const cancel = useCancelLeadImport();
  const rows = res?.data ?? [];
  const busy = ["queued", "running"].includes(imp.status);
  const percent = imp.total_rows ? Math.round((imp.processed_rows / imp.total_rows) * 100) : 0;

  return (
    <>
      {busy && (
        <Card>
          <CardContent className="space-y-2 pt-4 text-sm">
            <div className="flex justify-between">
              <span>
                Imported {imp.processed_rows} of {imp.total_rows} rows
              </span>
              <span className="tabular-nums">{percent}%</span>
            </div>
            <div className="h-2 overflow-hidden rounded bg-muted" role="progressbar" aria-valuenow={percent} aria-valuemin={0} aria-valuemax={100}>
              <div className="bg-primary h-full transition-all" style={{ width: `${percent}%` }} />
            </div>
            <div className="flex justify-end">
              <Button size="sm" variant="ghost" onClick={() => cancel.mutate(imp.id)} disabled={cancel.isLoading}>
                Stop import
              </Button>
            </div>
          </CardContent>
        </Card>
      )}
      {imp.status === "failed" && (
        <p className="rounded-md border border-red-500/30 bg-red-500/10 px-4 py-2 text-sm text-red-700 dark:text-red-300">
          The import stopped: {imp.error_message}. It will retry automatically; you can also retry it from Failed jobs.
        </p>
      )}
      <SummaryGrid summary={imp.summary} />

      <Card>
        <CardHeader className="flex flex-row items-center justify-between gap-2 pb-2">
          <CardTitle className="text-base">Rows</CardTitle>
          <div className="flex items-center gap-2">
            <div className="w-56">
              <SimpleSelect
                value={status}
                onChange={(v) => setStatus(v)}
                emptyLabel="All rows"
                options={Object.entries(ROW_OUTCOME).map(([value, label]) => ({ value, label }))}
              />
            </div>
            {(imp.summary.error > 0 || imp.summary.skipped > 0) && (
              <Button size="sm" variant="outline" asChild>
                <a href={leadImportErrorsUrl(imp.id, true)} download>
                  <Download className="mr-1 h-4 w-4" /> Problem rows (CSV)
                </a>
              </Button>
            )}
          </div>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-16">Row</TableHead>
                <TableHead>Result</TableHead>
                <TableHead>Details</TableHead>
                <TableHead />
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.length === 0 && (
                <TableRow>
                  <TableCell colSpan={4} className="py-8 text-center text-sm text-muted-foreground">
                    No rows here.
                  </TableCell>
                </TableRow>
              )}
              {rows.map((r) => (
                <TableRow key={r.row_number}>
                  <TableCell className="tabular-nums">{r.row_number}</TableCell>
                  <TableCell className="text-sm">{ROW_OUTCOME[r.status] ?? r.status}</TableCell>
                  <TableCell className="max-w-lg text-xs text-muted-foreground">
                    {r.message ?? (r.data ? Object.values(r.data).filter(Boolean).slice(0, 4).join(" · ") : "")}
                  </TableCell>
                  <TableCell className="text-right">
                    {r.lead_id && (
                      <Link href={`/leads/${r.lead_id}`} className="text-xs underline">
                        Open lead
                      </Link>
                    )}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
          {res?.meta?.total > rows.length && (
            <p className="mt-2 text-xs text-muted-foreground">
              Showing the first {rows.length} of {res.meta.total}. Download the CSV for the full list of problem rows.
            </p>
          )}
        </CardContent>
      </Card>
    </>
  );
}
