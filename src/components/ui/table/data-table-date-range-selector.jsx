"use client";

import { DateRangePicker } from "@/components/ui/date-range-picker";

// Table toolbar date filter (BW Task's date range picker). Picking only
// changes the ends that were chosen, as before.
export function DataTableDatePickerWithRange({
  className,
  startDate,
  setStartDate,
  endDate,
  setEndDate,
}) {
  return (
    <DateRangePicker
      className={className}
      buttonClassName="w-[300px]"
      placeholder="Pick a date"
      clearable={false}
      startDate={startDate}
      endDate={endDate}
      setStartDate={(d) => d && setStartDate(d)}
      setEndDate={(d) => d && setEndDate(d)}
    />
  );
}
