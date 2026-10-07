"use client";
import { useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { FileSpreadsheet, Upload } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useImportGoogleSheet, useLeadImports, usePracticeFeatures, useUploadLeadImport } from "@/hooks/use-leads-module";
import { formatDateTime } from "@/features/leads/components/shared";
import { ImportStatus } from "./import-status";

export default function LeadImportsPage() {
  const router = useRouter();
  const [page, setPage] = useState(1);
  const { data: features = [] } = usePracticeFeatures();
  const { data: res } = useLeadImports({ page });
  const imports = res?.data ?? [];
  const meta = res?.meta ?? { total: 0, limit: 20 };
  const enabled = features.find((f) => f.key === "google_leads");
  const anyClinic = enabled?.enabled || enabled?.clinics?.some((c) => c.enabled);
  const open = (r) => router.push(`/settings/lead-imports/${r.data.id}`);

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-3xl font-bold tracking-tight">Import leads</h2>
        <p className="text-sm text-muted-foreground">
          Bring in leads from a CSV or Excel file, or a Google Sheet. You&apos;ll match the columns and see a dry run before anything is
          created.
        </p>
      </div>

      {enabled && !anyClinic ? (
        <p className="rounded-md border bg-muted/50 px-4 py-3 text-sm text-foreground">
          Importing is part of the Google leads add-on.{" "}
          <Link href="/settings/add-ons" className="font-medium underline">
            Turn it on in Add-ons
          </Link>
          .
        </p>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          <FileCard onCreated={open} />
          <SheetCard onCreated={open} />
        </div>
      )}

      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-base">History</CardTitle>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Source</TableHead>
                <TableHead>Started</TableHead>
                <TableHead>By</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Created / merged / skipped / errors</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {imports.length === 0 && (
                <TableRow>
                  <TableCell colSpan={5} className="py-8 text-center text-sm text-muted-foreground">
                    No imports yet.
                  </TableCell>
                </TableRow>
              )}
              {imports.map((imp) => (
                <TableRow key={imp.id} className="cursor-pointer" onClick={() => router.push(`/settings/lead-imports/${imp.id}`)}>
                  <TableCell>
                    <div className="font-medium">{imp.source_name}</div>
                    <div className="text-xs text-muted-foreground">{imp.total_rows} rows</div>
                  </TableCell>
                  <TableCell className="text-sm">{formatDateTime(imp.created_at)}</TableCell>
                  <TableCell className="text-sm">{imp.created_by_name ?? "—"}</TableCell>
                  <TableCell>
                    <ImportStatus status={imp.status} />
                  </TableCell>
                  <TableCell className="text-right text-sm tabular-nums">
                    {(imp.summary.created ?? 0) + (imp.summary.flagged ?? 0)} / {imp.summary.merged ?? 0} / {imp.summary.skipped ?? 0} /{" "}
                    {imp.summary.error ?? 0}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
          {meta.total > meta.limit && (
            <div className="mt-3 flex justify-end gap-2">
              <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => setPage(page - 1)}>
                Previous
              </Button>
              <Button variant="outline" size="sm" disabled={page * meta.limit >= meta.total} onClick={() => setPage(page + 1)}>
                Next
              </Button>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

function FileCard({ onCreated }) {
  const input = useRef(null);
  const upload = useUploadLeadImport({ onSuccess: onCreated });
  const choose = (file) => {
    if (!file) return;
    const form = new FormData();
    form.append("file", file);
    upload.mutate(form);
  };
  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="flex items-center gap-2 text-base">
          <Upload className="h-4 w-4" /> CSV or Excel file
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-3 text-sm">
        <p className="text-muted-foreground">The first row must hold the column headings (e.g. Name, Phone, Email).</p>
        <input
          ref={input}
          type="file"
          accept=".csv,.xlsx,.xls,text/csv"
          className="hidden"
          onChange={(e) => {
            choose(e.target.files?.[0]);
            e.target.value = "";
          }}
        />
        <Button size="sm" disabled={upload.isLoading} onClick={() => input.current?.click()}>
          {upload.isLoading ? "Reading…" : "Choose file"}
        </Button>
      </CardContent>
    </Card>
  );
}

function SheetCard({ onCreated }) {
  const [url, setUrl] = useState("");
  const sheet = useImportGoogleSheet({ onSuccess: onCreated });
  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="flex items-center gap-2 text-base">
          <FileSpreadsheet className="h-4 w-4" /> Google Sheet
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-3 text-sm">
        <p className="text-muted-foreground">
          Share the sheet as “Anyone with the link can view”, then paste its link. The tab open in the link is imported.
        </p>
        <div className="space-y-1.5">
          <Label htmlFor="sheet-url" className="sr-only">
            Sheet link
          </Label>
          <Input id="sheet-url" value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://docs.google.com/spreadsheets/d/…" />
        </div>
        <Button size="sm" disabled={!url.trim() || sheet.isLoading} onClick={() => sheet.mutate({ url: url.trim() })}>
          {sheet.isLoading ? "Fetching…" : "Fetch sheet"}
        </Button>
      </CardContent>
    </Card>
  );
}
