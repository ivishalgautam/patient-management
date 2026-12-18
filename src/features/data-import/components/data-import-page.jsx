"use client";
import { useRef, useState } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { toast } from "@/lib/toast";
import { CheckCircle2, FileSpreadsheet, Loader2, Upload } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { SimpleSelect } from "@/features/leads/components/shared";
import { useCurrentClinic } from "@/hooks/use-accounts";
import { errorMessage } from "@/hooks/use-leads-module";
import useFetchServices from "@/hooks/use-fetch-services";
import { getImportKinds, previewImport, runImport } from "@/services/data-import-service";
import { cn } from "@/lib/utils";

// Rows go to the server in chunks so a big export doesn't hit request limits
// and the user sees progress.
const CHUNK = 1000;
const ORDER = ["patients", "treatments", "payments"];
const NONE = "__none";

export default function DataImportPage() {
  const { clinic } = useCurrentClinic();
  const kinds = useQuery({ queryKey: ["data-import-kinds"], queryFn: getImportKinds, staleTime: Infinity });
  const services = useFetchServices();
  const fileRef = useRef(null);

  const [file, setFile] = useState(null);
  const [kind, setKind] = useState("patients");
  const [mapping, setMapping] = useState({});
  const [fallback, setFallback] = useState(null);
  const [result, setResult] = useState(null);
  const [progress, setProgress] = useState(null);

  const preview = useMutation({
    mutationFn: (f) => {
      const form = new FormData();
      form.append("file", f);
      return previewImport(form);
    },
    onSuccess: (res) => {
      setFile(res.data);
      setKind(res.data.kind);
      setMapping(res.data.suggestions[res.data.kind] ?? {});
      setResult(null);
    },
    onError: (e) => toast.error(errorMessage(e)),
  });

  const run = useMutation({
    mutationFn: async (dryRun) => {
      const total = { created: 0, updated: 0, skipped: 0, errors: [], total: file.rows.length, dry_run: dryRun };
      for (let i = 0; i < file.rows.length; i += CHUNK) {
        setProgress({ done: i, total: file.rows.length });
        const res = await runImport({
          kind,
          clinic_id: clinic.id,
          mapping,
          rows: file.rows.slice(i, i + CHUNK),
          fallback_service_id: fallback || null,
          dry_run: dryRun,
        });
        const r = res.data;
        total.created += r.created;
        total.updated += r.updated;
        total.skipped += r.skipped;
        total.errors.push(...r.errors.map((e) => ({ ...e, row: e.row + i })));
      }
      return total;
    },
    onSuccess: (r) => {
      setResult(r);
      if (!r.dry_run) toast.success(`Imported ${r.created + r.updated} of ${r.total} rows.`);
    },
    onError: (e) => toast.error(errorMessage(e)),
    onSettled: () => setProgress(null),
  });

  const fields = kinds.data?.data?.[kind]?.fields ?? [];
  const headerOptions = (file?.headers ?? []).map((h) => ({ value: h, label: h }));
  const serviceOptions = (services.data ?? []).map(({ id, name }) => ({ value: id, label: name }));
  const ready = file && clinic && mapping.case_number;
  const changeKind = (k) => {
    setKind(k);
    setMapping(file?.suggestions[k] ?? {});
    setResult(null);
  };

  return (
    <div className="space-y-6">
      <ol className="grid gap-3 text-sm text-muted-foreground md:grid-cols-3">
        <Step n={1} title="Patients first">Export the patient list and import it. The case number links everything else.</Step>
        <Step n={2} title="Then treatments">Each row becomes a treatment with its cost, on the patient with that case number.</Step>
        <Step n={3} title="Then payments">Payments pay off the oldest unpaid treatments; any extra becomes advance.</Step>
      </ol>

      <section className="rounded-xl border bg-card p-5">
        <input
          ref={fileRef}
          type="file"
          accept=".xlsx,.xls,.csv"
          className="hidden"
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) preview.mutate(f);
            e.target.value = "";
          }}
        />
        <div className="flex flex-wrap items-center gap-4">
          <div className="flex size-11 items-center justify-center rounded-lg bg-muted">
            <FileSpreadsheet className="size-5" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="font-medium">{file ? `${file.rows.length.toLocaleString("en-IN")} rows found` : "Choose an Excel or CSV file"}</p>
            <p className="text-sm text-muted-foreground">
              {file ? `Columns: ${file.headers.join(", ")}` : "In Dentee: Administrator → Import/Export Data → Export."}
            </p>
          </div>
          <Button variant={file ? "outline" : "default"} onClick={() => fileRef.current?.click()} disabled={preview.isLoading}>
            {preview.isLoading ? <Loader2 className="animate-spin" /> : <Upload />}
            {file ? "Choose another file" : "Choose file"}
          </Button>
        </div>
      </section>

      {file ? (
        <section className="space-y-5 rounded-xl border bg-card p-5">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-sm font-medium">This file has</span>
            {ORDER.map((k) => (
              <button
                key={k}
                type="button"
                onClick={() => changeKind(k)}
                className={cn(
                  "rounded-full border px-3 py-1 text-sm transition-colors",
                  k === kind ? "border-primary bg-primary text-primary-foreground" : "hover:bg-muted",
                )}
              >
                {kinds.data?.data?.[k]?.label ?? k}
              </button>
            ))}
          </div>

          <div>
            <h3 className="mb-1 font-medium">Match the columns</h3>
            <p className="mb-3 text-sm text-muted-foreground">We matched what we could. Leave a field empty to skip it.</p>
            <div className="grid gap-x-6 gap-y-3 sm:grid-cols-2 lg:grid-cols-3">
              {fields.map((f) => (
                <div key={f.key} className="space-y-1">
                  <Label className="text-xs">
                    {f.label}
                    {f.key === "case_number" ? <span className="text-destructive"> *</span> : null}
                  </Label>
                  <SimpleSelect
                    value={mapping[f.key] ?? NONE}
                    emptyValue={NONE}
                    emptyLabel="Not in this file"
                    options={headerOptions}
                    onChange={(v) => {
                      setMapping((m) => {
                        const next = { ...m };
                        if (v) next[f.key] = v;
                        else delete next[f.key];
                        return next;
                      });
                      setResult(null);
                    }}
                  />
                </div>
              ))}
            </div>
          </div>

          {kind === "treatments" ? (
            <div className="max-w-md space-y-1">
              <Label className="text-xs">Treatments not in your catalogue become</Label>
              <SimpleSelect value={fallback ?? NONE} emptyValue={NONE} emptyLabel="Skip those rows" options={serviceOptions} onChange={setFallback} />
              <p className="text-xs text-muted-foreground">The original name is kept in the treatment notes.</p>
            </div>
          ) : null}

          <Sample file={file} mapping={mapping} fields={fields} />

          <div className="flex flex-wrap items-center gap-3 border-t pt-4">
            <Button variant="outline" disabled={!ready || run.isLoading} onClick={() => run.mutate(true)}>
              {run.isLoading && run.variables === true ? <Loader2 className="animate-spin" /> : null}
              Test run
            </Button>
            <Button disabled={!ready || run.isLoading || !result?.dry_run} onClick={() => run.mutate(false)}>
              {run.isLoading && run.variables === false ? <Loader2 className="animate-spin" /> : null}
              Import {file.rows.length.toLocaleString("en-IN")} rows
            </Button>
            <span className="text-sm text-muted-foreground">
              {!clinic
                ? "Pick a clinic in the header first."
                : !mapping.case_number
                  ? "Match the case number column."
                  : progress
                    ? `Working… ${progress.done.toLocaleString("en-IN")} of ${progress.total.toLocaleString("en-IN")}`
                    : result?.dry_run
                      ? `Test run done. Nothing was saved. Importing into ${clinic.name}.`
                      : "Run a test first: it checks every row and saves nothing."}
            </span>
          </div>

          {result ? <Result result={result} /> : null}
        </section>
      ) : null}
    </div>
  );
}

function Step({ n, title, children }) {
  return (
    <li className="rounded-xl border bg-card p-4">
      <p className="mb-1 font-medium text-foreground">
        <span className="mr-2 tabular-nums text-muted-foreground">{n}</span>
        {title}
      </p>
      {children}
    </li>
  );
}

function Sample({ file, mapping, fields }) {
  const used = fields.filter((f) => mapping[f.key]);
  if (!used.length) return null;
  return (
    <div>
      <h3 className="mb-2 text-sm font-medium">First rows, as they will be read</h3>
      <div className="overflow-x-auto rounded-lg border">
        <table className="w-full text-sm">
          <thead className="bg-muted/50 text-left text-xs text-muted-foreground">
            <tr>
              {used.map((f) => (
                <th key={f.key} className="whitespace-nowrap px-3 py-2 font-medium">
                  {f.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {file.rows.slice(0, 5).map((row, i) => (
              <tr key={i} className="border-t">
                {used.map((f) => (
                  <td key={f.key} className="max-w-56 truncate whitespace-nowrap px-3 py-2">
                    {row[mapping[f.key]] || <span className="text-muted-foreground">–</span>}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function Result({ result }) {
  return (
    <div className="space-y-3 rounded-lg bg-muted/40 p-4">
      <p className="flex items-center gap-2 font-medium">
        <CheckCircle2 className="size-4 text-emerald-600" />
        {result.dry_run ? "Test run: this is what would happen" : "Import finished"}
      </p>
      <div className="flex flex-wrap gap-6 text-sm">
        <Stat label={result.dry_run ? "Would be added" : "Added"} value={result.created} />
        <Stat label={result.dry_run ? "Would be updated" : "Updated"} value={result.updated} />
        <Stat label="Skipped" value={result.skipped} tone={result.skipped ? "text-destructive" : ""} />
      </div>
      {result.errors.length ? (
        <div className="max-h-64 overflow-y-auto rounded-md border bg-background text-sm">
          {result.errors.map((e) => (
            <div key={`${e.row}-${e.message}`} className="flex gap-3 border-b px-3 py-1.5 last:border-0">
              <span className="w-16 shrink-0 tabular-nums text-muted-foreground">Row {e.row}</span>
              <span>{e.message}</span>
            </div>
          ))}
        </div>
      ) : null}
      {result.skipped > result.errors.length ? (
        <p className="text-xs text-muted-foreground">Showing the first {result.errors.length} problems.</p>
      ) : null}
    </div>
  );
}

function Stat({ label, value, tone }) {
  return (
    <div>
      <p className="text-xs text-muted-foreground">{label}</p>
      <p className={cn("text-xl font-semibold tabular-nums", tone)}>{value.toLocaleString("en-IN")}</p>
    </div>
  );
}
