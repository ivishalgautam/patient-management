"use client";
import { useState } from "react";
import { useSearchParams } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { toast } from "@/lib/toast";
import { Download, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useCurrentClinic } from "@/hooks/use-accounts";
import { rupee } from "@/lib/intl";
import { cn } from "@/lib/utils";
import { downloadClinicReport, getClinicReport, getReportList } from "@/services/clinic-report-service";
import { PRESETS, presetRange } from "../lib";

const cell = (value, type) => {
  if (value == null || value === "") return "–";
  if (type === "money") return rupee.format(value);
  if (type === "percent") return `${value}%`;
  if (type === "date") return new Date(`${value}T00:00:00`).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
  return value;
};
const numeric = (type) => ["money", "number", "percent"].includes(type);

export default function ReportsPage() {
  const params = useSearchParams();
  const { clinic } = useCurrentClinic();
  const [key, setKey] = useState(params.get("report") ?? "collection");
  const [range, setRange] = useState(presetRange("this-month"));
  const [downloading, setDownloading] = useState(false);

  const list = useQuery({ queryKey: ["report-list"], queryFn: getReportList, select: (r) => r.data, staleTime: Infinity });
  const report = useQuery({
    queryKey: ["clinic-report", key, clinic?.id, range.from, range.to],
    queryFn: () => getClinicReport(key, { clinic_id: clinic.id, ...range }),
    enabled: !!clinic?.id && range.from <= range.to,
    select: (r) => r.data,
    keepPreviousData: true,
  });
  const def = list.data?.find((r) => r.key === key);

  const download = async () => {
    setDownloading(true);
    try {
      await downloadClinicReport(key, { clinic_id: clinic.id, ...range });
    } catch (e) {
      toast.error(e.message);
    } finally {
      setDownloading(false);
    }
  };

  if (!clinic) return <p className="text-sm text-muted-foreground">Pick a clinic in the header.</p>;

  return (
    <div className="grid gap-6 lg:grid-cols-[220px_1fr]">
      <nav className="flex gap-1 overflow-x-auto lg:flex-col" aria-label="Reports">
        {(list.data ?? []).map((r) => (
          <button
            key={r.key}
            type="button"
            onClick={() => setKey(r.key)}
            aria-current={r.key === key ? "page" : undefined}
            className={cn("whitespace-nowrap rounded-lg px-3 py-2 text-left text-sm", r.key === key ? "bg-primary/10 font-medium text-primary" : "hover:bg-muted")}
          >
            {r.title}
          </button>
        ))}
      </nav>

      <section className="min-w-0 space-y-4">
        <div className="flex flex-wrap items-center gap-2">
          {def?.ranged !== false ? (
            <>
              {PRESETS.map((p) => {
                const r = presetRange(p.key);
                const on = r.from === range.from && r.to === range.to;
                return (
                  <button
                    key={p.key}
                    type="button"
                    onClick={() => setRange(r)}
                    className={cn("rounded-full border px-3 py-1 text-sm", on ? "border-primary bg-primary text-primary-foreground" : "hover:bg-muted")}
                  >
                    {p.label}
                  </button>
                );
              })}
              <Input type="date" value={range.from} max={range.to} onChange={(e) => setRange((r) => ({ ...r, from: e.target.value }))} className="h-8 w-40" aria-label="From" />
              <span className="text-sm text-muted-foreground">to</span>
              <Input type="date" value={range.to} min={range.from} onChange={(e) => setRange((r) => ({ ...r, to: e.target.value }))} className="h-8 w-40" aria-label="To" />
            </>
          ) : (
            <p className="text-sm text-muted-foreground">Everything owed today, across all dates.</p>
          )}
          <Button variant="outline" className="ml-auto" onClick={download} disabled={downloading || !report.data?.rows.length}>
            {downloading ? <Loader2 className="animate-spin" /> : <Download />}
            Excel
          </Button>
        </div>

        <div className="overflow-hidden rounded-xl border bg-card">
          {report.isLoading ? (
            <p className="p-8 text-center text-sm text-muted-foreground">Loading…</p>
          ) : !report.data?.rows.length ? (
            <p className="p-8 text-center text-sm text-muted-foreground">Nothing in this period.</p>
          ) : (
            <div className="max-h-[70vh] overflow-auto">
              <table className="w-full text-sm">
                <thead className="sticky top-0 z-10 bg-popover text-xs text-muted-foreground shadow-[0_1px_0_var(--border)]">
                  <tr>
                    {report.data.columns.map((c) => (
                      <th key={c.key} className={cn("whitespace-nowrap px-4 py-2.5 font-medium", numeric(c.type) ? "text-right" : "text-left")}>
                        {c.label}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {report.data.rows.map((row, i) => (
                    <tr key={i} className="border-t">
                      {report.data.columns.map((c) => (
                        <td key={c.key} className={cn("whitespace-nowrap px-4 py-2", numeric(c.type) && "text-right tabular-nums", c.key === "method" && "uppercase")}>
                          {cell(row[c.key], c.type)}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
                {Object.keys(report.data.totals).length ? (
                  <tfoot className="sticky bottom-0 z-10 bg-popover font-semibold shadow-[0_-1px_0_var(--border)]">
                    <tr>
                      {report.data.columns.map((c, i) => (
                        <td key={c.key} className={cn("whitespace-nowrap bg-muted px-4 py-2.5", numeric(c.type) && "text-right tabular-nums")}>
                          {i === 0 ? `Total · ${report.data.rows.length} rows` : c.key in report.data.totals ? cell(report.data.totals[c.key], c.type) : ""}
                        </td>
                      ))}
                    </tr>
                  </tfoot>
                ) : null}
              </table>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
