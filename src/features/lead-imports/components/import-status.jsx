"use client";

export const IMPORT_STATUS = {
  draft: { label: "Not started", className: "bg-muted text-foreground" },
  queued: { label: "Queued", className: "bg-blue-500/10 text-blue-700 dark:text-blue-300" },
  running: { label: "Importing", className: "bg-blue-500/10 text-blue-700 dark:text-blue-300" },
  completed: { label: "Done", className: "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300" },
  failed: { label: "Failed", className: "bg-red-500/10 text-red-700 dark:text-red-300" },
  cancelled: { label: "Cancelled", className: "bg-muted text-muted-foreground" },
};

export const ROW_OUTCOME = {
  created: "New lead",
  flagged: "New lead (possible duplicate)",
  merged: "Added to existing lead",
  skipped: "Skipped (already exists)",
  error: "Problem",
  pending: "Waiting",
};

export function ImportStatus({ status }) {
  const s = IMPORT_STATUS[status] ?? IMPORT_STATUS.draft;
  return <span className={`rounded px-2 py-0.5 text-xs font-medium ${s.className}`}>{s.label}</span>;
}
