"use client";

export const IMPORT_STATUS = {
  draft: { label: "Not started", className: "bg-gray-100 text-gray-700" },
  queued: { label: "Queued", className: "bg-blue-50 text-blue-800" },
  running: { label: "Importing", className: "bg-blue-50 text-blue-800" },
  completed: { label: "Done", className: "bg-emerald-50 text-emerald-800" },
  failed: { label: "Failed", className: "bg-red-50 text-red-800" },
  cancelled: { label: "Cancelled", className: "bg-gray-100 text-gray-500" },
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
