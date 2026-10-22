"use client";

import * as React from "react";
import { format } from "date-fns";
import { CalendarIcon, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { Label } from "@/components/ui/label";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { toDate, toDateString } from "@/components/ui/date-picker";

// BW Task's date range picker: one button, a two-month calendar. Dates go
// in and out as "yyyy-MM-dd" strings ("" when not set). onRangeChange gets
// both ends in one call ({ from, to }); otherwise setStartDate/setEndDate.
export function DateRangePicker({
  id = "date-picker-range",
  title,
  placeholder = "Pick a date range",
  startDate,
  setStartDate,
  endDate,
  setEndDate,
  onRangeChange,
  numberOfMonths = 2,
  align = "start",
  className,
  buttonClassName,
  disabled,
  clearable = true,
  dateFormat = "dd MMM yyyy",
}) {
  const range = React.useMemo(() => ({ from: toDate(startDate), to: toDate(endDate) }), [startDate, endDate]);

  const handleSelect = (next) => {
    if (onRangeChange) return onRangeChange({ from: toDateString(next?.from), to: toDateString(next?.to) });
    setStartDate?.(toDateString(next?.from));
    setEndDate?.(toDateString(next?.to));
  };

  return (
    <div className={cn("grid w-full gap-1", className)}>
      {title && <Label htmlFor={id}>{title}</Label>}
      <Popover>
        <PopoverTrigger asChild>
          <Button
            type="button"
            variant="outline"
            id={id}
            disabled={disabled}
            className={cn("w-full justify-start px-2.5 font-normal", !range.from && "text-muted-foreground", buttonClassName)}
          >
            <CalendarIcon className="opacity-60" />
            <span className="truncate">
              {range.from ? (
                range.to ? (
                  <>
                    {format(range.from, dateFormat)} – {format(range.to, dateFormat)}
                  </>
                ) : (
                  format(range.from, dateFormat)
                )
              ) : (
                placeholder
              )}
            </span>
            {clearable && range.from && !disabled && (
              <span
                role="button"
                tabIndex={-1}
                aria-label="Clear dates"
                className="hover:text-foreground text-muted-foreground ml-auto"
                onClick={(e) => {
                  e.stopPropagation();
                  handleSelect(undefined);
                }}
              >
                <X />
              </span>
            )}
          </Button>
        </PopoverTrigger>
        <PopoverContent className="w-auto p-0" align={align}>
          <Calendar mode="range" defaultMonth={range.from} selected={range} onSelect={handleSelect} numberOfMonths={numberOfMonths} />
        </PopoverContent>
      </Popover>
    </div>
  );
}
