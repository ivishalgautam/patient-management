"use client";
import { useState } from "react";
import { Check, ChevronsUpDown, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

// BW Task's searchable single select. data is [{ value, label }];
// onChange gets the chosen value, or null from "Clear selection". With
// returnOption, value and onChange use the whole { value, label } option
// (for forms that store the option, as react-select did).
export default function CommandMenu({
  id,
  data = [],
  value,
  onChange,
  placeholder = "Select an option",
  searchPlaceholder = "Search...",
  emptyMessage = "No items found.",
  clearLabel = "Clear selection",
  clearable = true,
  className = "",
  disabled,
  isLoading,
  isError,
  error,
  emptyActions,
  size = "default",
  returnOption = false,
}) {
  const [open, setOpen] = useState(false);

  if (isError)
    return <p className="text-destructive text-sm">{error?.response?.data?.message ?? error?.message ?? "Couldn't load the options."}</p>;
  if (isLoading) return <Skeleton className="h-9 w-full" />;

  const raw = returnOption ? value?.value : value;
  const selected =
    raw === null || raw === undefined || raw === ""
      ? null
      : (data.find((item) => String(item.value) === String(raw)) ?? (returnOption && value?.label ? value : null));
  const pick = (item) => onChange?.(returnOption ? item : item.value);

  return (
    <Popover open={open} onOpenChange={setOpen} modal={true}>
      <PopoverTrigger asChild disabled={disabled}>
        <Button
          id={id}
          type="button"
          variant="outline"
          role="combobox"
          aria-expanded={open}
          className={cn("w-full justify-between font-normal", !selected && "text-muted-foreground", className)}
          size={size}
        >
          <span className="truncate">{selected?.label ?? placeholder}</span>
          <ChevronsUpDown className="opacity-50" />
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-[var(--radix-popover-trigger-width)] min-w-48 p-0" align="start">
        {/* Plain substring search: every use picks a real record, so fuzzy matches would surface unrelated rows. */}
        <Command filter={(itemValue, search) => (itemValue.toLowerCase().includes(search.toLowerCase()) ? 1 : 0)}>
          <CommandInput placeholder={searchPlaceholder} className="h-9" />
          <CommandList>
            <CommandEmpty>
              <div className="space-y-2">
                <div>{emptyMessage}</div>
                {emptyActions}
              </div>
            </CommandEmpty>
            {clearable && selected && (
              <CommandGroup>
                <CommandItem
                  value={`__clear__ ${clearLabel}`}
                  onSelect={() => {
                    onChange?.(null);
                    setOpen(false);
                  }}
                  className="text-muted-foreground"
                >
                  {clearLabel}
                  <X className="ml-auto" />
                </CommandItem>
              </CommandGroup>
            )}
            <CommandGroup>
              {data.map((item) => (
                <CommandItem
                  value={`${item.label} ${item.value}`}
                  key={item.value}
                  disabled={item.disabled}
                  onSelect={() => {
                    pick(item);
                    setOpen(false);
                  }}
                >
                  <span className="truncate">{item.label}</span>
                  <Check className={cn("ml-auto opacity-0", String(item.value) === String(raw) && "opacity-100")} />
                </CommandItem>
              ))}
            </CommandGroup>
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
}
