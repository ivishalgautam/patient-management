"use client";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { cn } from "@/lib/utils";
import { useOwners } from "@/hooks/use-leads-module";

export const ALL = "__all__";
export const NONE = "__none__";

export const LEAD_SOURCES = ["Walk-in", "Phone Call", "Website", "Facebook", "Instagram", "Google", "Referral", "WhatsApp"];

export function formatDateTime(value) {
  if (!value) return "—";
  return new Date(value).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" });
}

export function formatDate(value) {
  if (!value) return "—";
  return new Date(value).toLocaleDateString("en-IN", { dateStyle: "medium" });
}

export function StagePill({ name, color, className }) {
  return (
    <span
      className={cn("inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-xs font-medium", className)}
      style={{ borderColor: color, color }}
    >
      <span className="h-2 w-2 rounded-full" style={{ backgroundColor: color }} />
      {name}
    </span>
  );
}

export function TagChips({ tags = [] }) {
  if (!tags.length) return null;
  return (
    <div className="flex flex-wrap gap-1">
      {tags.map((t) => (
        <span key={t.id ?? t.name} className="rounded bg-gray-100 px-1.5 py-0.5 text-[11px] text-gray-700">
          {t.name}
        </span>
      ))}
    </div>
  );
}

// Select with an explicit "all"/"none" option (Radix Select can't hold "").
export function SimpleSelect({ value, onChange, options, placeholder, emptyLabel, emptyValue = ALL, className }) {
  return (
    <Select value={value ?? emptyValue} onValueChange={(v) => onChange(v === emptyValue ? null : v)}>
      <SelectTrigger className={cn("h-9 w-full", className)}>
        <SelectValue placeholder={placeholder} />
      </SelectTrigger>
      <SelectContent>
        {emptyLabel && <SelectItem value={emptyValue}>{emptyLabel}</SelectItem>}
        {options.map((o) => (
          <SelectItem key={o.value} value={o.value}>
            {o.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

export function OwnerSelect({ value, onChange, emptyLabel = "Unassigned", className }) {
  const { data: owners = [] } = useOwners();
  return (
    <SimpleSelect
      className={className}
      value={value}
      onChange={onChange}
      emptyValue={NONE}
      emptyLabel={emptyLabel}
      placeholder="Owner"
      options={owners.map((o) => ({ value: o.id, label: `${o.fullname}${o.role === "doctor" ? " (Doctor)" : ""}` }))}
    />
  );
}

// Input for one custom field, by type.
export function CustomFieldInput({ field, value, onChange, id }) {
  switch (field.field_type) {
    case "textarea":
      return <Textarea id={id} value={value ?? ""} onChange={(e) => onChange(e.target.value)} rows={3} />;
    case "number":
      return <Input id={id} type="number" value={value ?? ""} onChange={(e) => onChange(e.target.value)} />;
    case "date":
      return <Input id={id} type="date" value={value ?? ""} onChange={(e) => onChange(e.target.value)} />;
    case "checkbox":
      return (
        <div className="flex h-9 items-center">
          <Checkbox id={id} checked={!!value} onCheckedChange={(c) => onChange(!!c)} />
        </div>
      );
    case "dropdown":
      return (
        <SimpleSelect
          value={value || null}
          onChange={onChange}
          emptyValue={NONE}
          emptyLabel="—"
          options={field.options.map((o) => ({ value: o, label: o }))}
        />
      );
    case "multi_select": {
      const selected = Array.isArray(value) ? value : [];
      const toggle = (option) =>
        onChange(selected.includes(option) ? selected.filter((o) => o !== option) : [...selected, option]);
      return (
        <div className="flex flex-wrap gap-1.5">
          {field.options.map((o) => (
            <button
              type="button"
              key={o}
              onClick={() => toggle(o)}
              className={cn(
                "rounded-full border px-2.5 py-1 text-xs transition-colors",
                selected.includes(o) ? "border-primary bg-primary text-primary-foreground" : "hover:bg-gray-50",
              )}
            >
              {o}
            </button>
          ))}
        </div>
      );
    }
    case "email":
      return <Input id={id} type="email" value={value ?? ""} onChange={(e) => onChange(e.target.value)} />;
    case "url":
      return <Input id={id} type="url" value={value ?? ""} placeholder="https://" onChange={(e) => onChange(e.target.value)} />;
    case "phone":
      return <Input id={id} type="tel" value={value ?? ""} onChange={(e) => onChange(e.target.value)} />;
    default:
      return <Input id={id} value={value ?? ""} onChange={(e) => onChange(e.target.value)} />;
  }
}

export function displayCustomValue(field, value) {
  if (value === null || value === undefined || value === "") return "—";
  if (Array.isArray(value)) return value.join(", ") || "—";
  if (field.field_type === "checkbox") return value ? "Yes" : "No";
  if (field.field_type === "date") return formatDate(value);
  return String(value);
}
