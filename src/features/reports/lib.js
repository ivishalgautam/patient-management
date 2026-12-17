const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

export const PRESETS = [
  { key: "this-month", label: "This month" },
  { key: "last-month", label: "Last month" },
  { key: "quarter", label: "Last 3 months" },
  { key: "fy", label: "This financial year" },
];

// { from, to } as yyyy-mm-dd for a preset. The Indian financial year starts 1 April.
export function presetRange(key, now = new Date()) {
  const y = now.getFullYear();
  const m = now.getMonth();
  if (key === "last-month") return { from: iso(new Date(y, m - 1, 1)), to: iso(new Date(y, m, 0)) };
  if (key === "quarter") return { from: iso(new Date(y, m - 2, 1)), to: iso(now) };
  if (key === "fy") return { from: iso(new Date(m >= 3 ? y : y - 1, 3, 1)), to: iso(now) };
  return { from: iso(new Date(y, m, 1)), to: iso(now) };
}
