"use client";
import { Input } from "@/components/ui/input";
import { SimpleSelect } from "@/features/leads/components/shared";
import { RANGE_PRESETS, rangePreset } from "../lib";

// Preset (today / this month / FY…) plus explicit from–to dates.
export default function RangeFilter({ range, onChange }) {
  const preset = RANGE_PRESETS.find((p) => {
    const r = rangePreset(p.value);
    return r.from === range.from && r.to === range.to;
  })?.value;
  return (
    <div className="flex flex-wrap items-center gap-2">
      <SimpleSelect
        className="w-44"
        value={preset ?? "custom"}
        onChange={(v) => v && v !== "custom" && onChange(rangePreset(v))}
        options={[...RANGE_PRESETS, ...(preset ? [] : [{ value: "custom", label: "Custom range" }])]}
      />
      <Input type="date" className="h-9 w-40" aria-label="From" value={range.from} onChange={(e) => onChange({ ...range, from: e.target.value })} />
      <span className="text-muted-foreground text-sm">to</span>
      <Input type="date" className="h-9 w-40" aria-label="To" value={range.to} onChange={(e) => onChange({ ...range, to: e.target.value })} />
    </div>
  );
}
