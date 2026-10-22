"use client";

import { useState } from "react";
import { format } from "date-fns";
import { CalendarIcon } from "lucide-react";

import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { ScrollArea, ScrollBar } from "@/components/ui/scroll-area";

// BW Task's date + time picker: calendar plus hour and minute columns.
// value / onChange are Dates. With minDate today, past times are hidden
// (at least minutesGap minutes ahead).
export function DateTimePickerForm({ id, onChange, value, disabled, minDate = new Date(), maxDate, minutesGap = 5, minuteStep = 5, className }) {
  const [open, setOpen] = useState(false);
  const selectedDate = value ? new Date(value) : null;
  const today = new Date();
  const isToday =
    selectedDate &&
    selectedDate.getFullYear() === today.getFullYear() &&
    selectedDate.getMonth() === today.getMonth() &&
    selectedDate.getDate() === today.getDate();
  const limitToFuture = isToday && minDate && minDate <= today;

  const handleTimeChange = (hour, minute) => {
    const next = new Date(selectedDate ?? new Date());
    next.setHours(hour, minute, 0, 0);
    onChange(next);
  };

  // Picking a day keeps the chosen time (or starts at the next free slot).
  const handleDay = (day) => {
    if (!day) return onChange(null);
    const next = new Date(day);
    if (selectedDate) next.setHours(selectedDate.getHours(), selectedDate.getMinutes(), 0, 0);
    else next.setHours(10, 0, 0, 0);
    if (next < today && minDate && minDate <= today) {
      const soon = new Date(today.getTime() + minutesGap * 60_000);
      next.setHours(soon.getHours(), Math.ceil(soon.getMinutes() / minuteStep) * minuteStep, 0, 0);
    }
    onChange(next);
  };

  const hours = Array.from({ length: 24 }, (_, i) => i).filter((hour) => {
    if (!limitToFuture) return true;
    if (hour > today.getHours()) return true;
    return hour === today.getHours() && today.getMinutes() + minutesGap < 60;
  });
  const minutes = Array.from({ length: 60 / minuteStep }, (_, i) => i * minuteStep).filter((minute) => {
    if (!limitToFuture || selectedDate.getHours() > today.getHours()) return true;
    return selectedDate.getHours() === today.getHours() && minute >= today.getMinutes() + minutesGap;
  });

  const startOfMin = minDate ? new Date(minDate.getFullYear(), minDate.getMonth(), minDate.getDate()) : undefined;

  return (
    <Popover open={open} onOpenChange={setOpen} modal={true}>
      <PopoverTrigger asChild>
        <Button
          id={id}
          type="button"
          variant="outline"
          className={cn("w-full pl-3 text-left font-normal", !value && "text-muted-foreground", className)}
          disabled={disabled}
        >
          {selectedDate ? format(selectedDate, "dd MMM yyyy, HH:mm") : <span>Pick a date and time</span>}
          <CalendarIcon className="ml-auto h-4 w-4 opacity-50" />
        </Button>
      </PopoverTrigger>

      <PopoverContent className="w-auto p-0" align="start">
        <div className="sm:flex">
          <Calendar
            mode="single"
            selected={selectedDate ?? undefined}
            defaultMonth={selectedDate ?? undefined}
            onSelect={handleDay}
            disabled={[...(startOfMin ? [{ before: startOfMin }] : []), ...(maxDate ? [{ after: maxDate }] : [])]}
          />

          {selectedDate && (
            <div className="flex flex-col divide-y sm:h-75 sm:flex-row sm:divide-x sm:divide-y-0">
              <ScrollArea className="w-64 sm:w-auto">
                <div className="flex p-2 sm:flex-col">
                  {hours.map((hour) => (
                    <Button
                      key={hour}
                      type="button"
                      size="icon"
                      variant={selectedDate.getHours() === hour ? "default" : "ghost"}
                      className="aspect-square shrink-0 sm:w-full"
                      onClick={() => handleTimeChange(hour, selectedDate.getMinutes())}
                    >
                      {String(hour).padStart(2, "0")}
                    </Button>
                  ))}
                </div>
                <ScrollBar orientation="horizontal" className="sm:hidden" />
              </ScrollArea>
              <ScrollArea className="w-64 sm:w-auto">
                <div className="flex p-2 sm:flex-col">
                  {minutes.map((minute) => (
                    <Button
                      key={minute}
                      type="button"
                      size="icon"
                      variant={selectedDate.getMinutes() === minute ? "default" : "ghost"}
                      className="aspect-square shrink-0 sm:w-full"
                      onClick={() => handleTimeChange(selectedDate.getHours(), minute)}
                    >
                      {String(minute).padStart(2, "0")}
                    </Button>
                  ))}
                </div>
                <ScrollBar orientation="horizontal" className="sm:hidden" />
              </ScrollArea>
            </div>
          )}
        </div>
      </PopoverContent>
    </Popover>
  );
}
