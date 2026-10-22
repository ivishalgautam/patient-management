"use client";
import { Input } from "@/components/ui/input";
import { SimpleSelect } from "@/features/leads/components/shared";
import { RANGE_PRESETS, rangePreset } from "../lib";
import { DateRangePicker } from "@/components/ui/date-range-picker";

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
        options={[
          ...RANGE_PRESETS,
          ...(preset ? [] : [{ value: "custom", label: "Custom range" }]),
        ]}
      />
      <DateRangePicker
        className="w-64"
        buttonClassName="h-9"
        clearable={false}
        startDate={range.from}
        endDate={range.to}
        onRangeChange={({ from, to }) =>
          from && onChange({ from, to: to || from })
        }
      />
    </div>
  );
}
