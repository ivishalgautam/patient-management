"use client";

import { DateRangePicker } from "@/components/ui/date-range-picker";

// Accounts list date filter (BW Task's date range picker). Picking only
// changes the ends that were chosen, as before.
export function DatePickerWithRange({
  className,
  startDate,
  setStartDate,
  endDate,
  setEndDate,
}) {
  return (
    <DateRangePicker
      className={className}
      buttonClassName="min-w-[245px] rounded-full"
      placeholder="Pick a date"
      clearable={false}
      startDate={startDate}
      endDate={endDate}
      setStartDate={(d) => d && setStartDate(d)}
      setEndDate={(d) => d && setEndDate(d)}
    />
  );
}
