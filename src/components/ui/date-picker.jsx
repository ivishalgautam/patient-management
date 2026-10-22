"use client";

import * as React from "react";
import { format, isValid, parse } from "date-fns";
import { CalendarIcon, ChevronDownIcon, X } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { cn } from "@/lib/utils";

// "yyyy-MM-dd" (what the API and the old <input type="date"> used) or a Date.
export function toDate(value) {
  if (!value) return undefined;
  if (value instanceof Date) return isValid(value) ? value : undefined;
  const d = parse(String(value).slice(0, 10), "yyyy-MM-dd", new Date());
  return isValid(d) ? d : undefined;
}
export const toDateString = (date) => (date ? format(date, "yyyy-MM-dd") : "");

const yearsFromNow = (n) => new Date(new Date().getFullYear() + n, 11, 31);

// BW Task's date picker: a button that opens the calendar with month and
// year dropdowns. value / onChange use "yyyy-MM-dd" strings ("" when cleared);
// pass asDate to get Date objects instead.
export function DatePicker({
  id,
  value,
  onChange,
  disabled,
  className = "",
  placeholder = "Select date",
  min,
  max,
  fromYear = 1900,
  toYear,
  clearable = false,
  asDate = false,
  displayFormat = "dd MMM yyyy",
}) {
  const [open, setOpen] = React.useState(false);
  const selected = toDate(value);
  const minDate = toDate(min);
  const maxDate = toDate(max);
  const emit = (date) => onChange?.(asDate ? (date ?? null) : toDateString(date));

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          type="button"
          variant="outline"
          id={id}
          className={cn("w-full justify-between font-normal", !selected && "text-muted-foreground", className)}
          disabled={disabled}
        >
          <span className="flex items-center gap-2 truncate">
            <CalendarIcon className="opacity-60" />
            {selected ? format(selected, displayFormat) : placeholder}
          </span>
          {clearable && selected && !disabled ? (
            <span
              role="button"
              tabIndex={-1}
              aria-label="Clear date"
              className="hover:text-foreground text-muted-foreground"
              onClick={(e) => {
                e.stopPropagation();
                emit(undefined);
              }}
            >
              <X />
            </span>
          ) : (
            <ChevronDownIcon className="opacity-50" />
          )}
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-auto overflow-hidden p-0" align="start">
        <Calendar
          mode="single"
          selected={selected}
          defaultMonth={selected ?? maxDate ?? undefined}
          captionLayout="dropdown"
          startMonth={minDate ?? new Date(fromYear, 0, 1)}
          endMonth={maxDate ?? (toYear ? new Date(toYear, 11, 31) : yearsFromNow(5))}
          disabled={[...(minDate ? [{ before: minDate }] : []), ...(maxDate ? [{ after: maxDate }] : [])]}
          onSelect={(date) => {
            setOpen(false);
            emit(date);
          }}
        />
      </PopoverContent>
    </Popover>
  );
}
