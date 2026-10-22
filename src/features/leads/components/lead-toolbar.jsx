"use client";
import { useState } from "react";
import {
  ArrowDownUp,
  Columns3,
  Kanban,
  Search,
  SlidersHorizontal,
  Table2,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { cn } from "@/lib/utils";
import { useOwners } from "@/hooks/use-leads-module";
import { LEAD_SOURCES, SimpleSelect } from "./shared";
import { DateRangePicker } from "@/components/ui/date-range-picker";

export const LEAD_COLUMNS = [
  { value: "owner", label: "Owner" },
  { value: "contact", label: "Contact" },
  { value: "email", label: "Email" },
  { value: "pipeline", label: "Pipeline" },
  { value: "stage", label: "Stage" },
  { value: "win", label: "Win %" },
  { value: "source", label: "Source" },
  { value: "follow_up", label: "Follow-up" },
  { value: "created", label: "Created" },
  { value: "updated", label: "Updated" },
];
export const DEFAULT_COLUMNS = [
  "owner",
  "contact",
  "email",
  "pipeline",
  "stage",
  "win",
  "source",
  "created",
];

const SORTS = [
  { value: "created_at", label: "Created" },
  { value: "updated_at", label: "Updated" },
  { value: "next_follow_up_at", label: "Follow-up" },
  { value: "full_name", label: "Name" },
];
const FOLLOW_UPS = [
  { value: "overdue", label: "Overdue" },
  { value: "today", label: "Due today" },
  { value: "upcoming", label: "Upcoming" },
  { value: "none", label: "No follow-up" },
];

// FilterChip under the toolbar (BW Task's lead table actions).
export function FilterChip({ label, onRemove }) {
  return (
    <span className="bg-primary/8 text-primary border-primary/15 inline-flex h-6.5 items-center gap-1.5 rounded-md border pr-1 pl-2.5 text-xs font-medium">
      {label}
      <button
        type="button"
        onClick={onRemove}
        aria-label={`Remove ${label} filter`}
        className="hover:bg-primary/15 flex size-4 items-center justify-center rounded"
      >
        <X className="size-3" />
      </button>
    </span>
  );
}

export function ViewToggle({ view, setView }) {
  return (
    <div className="bg-muted/60 inline-flex gap-0.5 rounded-lg border p-1">
      {[
        ["list", "Table", Table2],
        ["kanban", "Kanban", Kanban],
      ].map(([key, label, Icon]) => (
        <Button
          key={key}
          size="sm"
          variant={view === key ? "default" : "ghost"}
          className="h-7 gap-1.5 rounded-md px-2.5 text-xs"
          onClick={() => setView(key)}
          aria-pressed={view === key}
        >
          <Icon className="size-3.5" /> {label}
        </Button>
      ))}
    </div>
  );
}

// Search, columns, sort, Filters popover, Clear and the view toggle on one row.
export default function LeadToolbar({
  f,
  setF,
  view,
  setView,
  pipelines,
  tags,
  customFields,
  columns,
  setColumns,
  search,
  setSearch,
  activeCount,
  onClear,
}) {
  const [open, setOpen] = useState(false);
  const { data: owners = [] } = useOwners();
  const pipeline = pipelines.find((p) => p.id === f.pipeline_id);
  const filterable = customFields.filter(
    (c) => c.is_filterable && !c.archived_at,
  );

  return (
    <div className="flex flex-wrap items-center gap-2">
      <div className="relative max-w-sm min-w-48 flex-1">
        <Search className="text-muted-foreground/70 absolute top-1/2 left-2.5 size-4 -translate-y-1/2" />
        <Input
          className="h-9 pl-8"
          placeholder="Search name, phone, email"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>
      <div className="bg-border h-6 w-px" />

      {view === "list" && (
        <Popover>
          <PopoverTrigger asChild>
            <Button variant="outline" className="gap-1.5">
              <Columns3 className="size-3.5" /> Columns
            </Button>
          </PopoverTrigger>
          <PopoverContent align="start" className="w-52 space-y-1 p-2">
            {LEAD_COLUMNS.map((c) => (
              <label
                key={c.value}
                className="hover:bg-muted flex cursor-pointer items-center gap-2 rounded px-2 py-1.5 text-sm"
              >
                <Checkbox
                  checked={columns.includes(c.value)}
                  onCheckedChange={(on) =>
                    setColumns(
                      on
                        ? [...columns, c.value]
                        : columns.filter((x) => x !== c.value),
                    )
                  }
                />
                {c.label}
              </label>
            ))}
            <Button
              variant="ghost"
              size="sm"
              className="w-full text-xs"
              onClick={() => setColumns(DEFAULT_COLUMNS)}
            >
              Reset columns
            </Button>
          </PopoverContent>
        </Popover>
      )}

      <Popover>
        <PopoverTrigger asChild>
          <Button variant="outline" className="gap-1.5">
            <ArrowDownUp className="size-3.5" /> Sort
          </Button>
        </PopoverTrigger>
        <PopoverContent align="start" className="w-64 space-y-3">
          <div className="space-y-1.5">
            <Label>Sort by</Label>
            <SimpleSelect
              value={f.sort}
              onChange={(v) => setF({ sort: v ?? "created_at" })}
              options={SORTS}
            />
          </div>
          <div className="space-y-1.5">
            <Label>Order</Label>
            <SimpleSelect
              value={f.order}
              onChange={(v) => setF({ order: v ?? "desc" })}
              options={[
                { value: "desc", label: "Newest / Z → A first" },
                { value: "asc", label: "Oldest / A → Z first" },
              ]}
            />
          </div>
        </PopoverContent>
      </Popover>

      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <Button
            variant="outline"
            className={cn(
              "relative gap-1.5",
              activeCount > 0 && "border-primary/40",
            )}
          >
            <SlidersHorizontal className="size-3.5" /> Filters
            {activeCount > 0 && (
              <span className="bg-primary text-primary-foreground ml-0.5 inline-flex size-4.5 items-center justify-center rounded-full text-[10px] font-semibold">
                {activeCount}
              </span>
            )}
          </Button>
        </PopoverTrigger>
        <PopoverContent
          align="start"
          className="max-h-[32rem] w-[min(32rem,calc(100vw-2rem))] space-y-4 overflow-auto"
        >
          <p className="text-muted-foreground text-sm">
            Filter leads by pipeline and stage
          </p>
          <div className="grid gap-2 sm:grid-cols-2">
            <Field label="Pipeline">
              <SimpleSelect
                value={pipeline?.id}
                onChange={(v) => setF({ pipeline_id: v, stage_id: null })}
                options={pipelines.map((p) => ({ value: p.id, label: p.name }))}
              />
            </Field>
            {view === "list" && (
              <Field label="Stage">
                <SimpleSelect
                  value={f.stage_id}
                  onChange={(v) => setF({ stage_id: v })}
                  emptyLabel="All stages"
                  options={(pipeline?.stages ?? []).map((s) => ({
                    value: s.id,
                    label: s.name,
                  }))}
                />
              </Field>
            )}
            <Field label="Assigned to">
              <SimpleSelect
                value={f.owner_id}
                onChange={(v) => setF({ owner_id: v })}
                emptyLabel="Anyone"
                options={[
                  { value: "me", label: "Me" },
                  { value: "unassigned", label: "Unassigned" },
                  ...owners.map((o) => ({ value: o.id, label: o.fullname })),
                ]}
              />
            </Field>
            <Field label="Source">
              <SimpleSelect
                value={f.source}
                onChange={(v) => setF({ source: v })}
                emptyLabel="Any source"
                options={LEAD_SOURCES.map((s) => ({ value: s, label: s }))}
              />
            </Field>
            <Field label="Tag">
              <SimpleSelect
                value={f.tag_id}
                onChange={(v) => setF({ tag_id: v })}
                emptyLabel="Any tag"
                options={tags.map((t) => ({ value: t.id, label: t.name }))}
              />
            </Field>
            <Field label="Follow-up">
              <SimpleSelect
                value={f.follow_up}
                onChange={(v) => setF({ follow_up: v })}
                emptyLabel="Any"
                options={FOLLOW_UPS}
              />
            </Field>
          </div>
          <div>
            <p className="text-muted-foreground mb-1 text-sm">
              Created date range
            </p>
            <DateRangePicker
              id="created-range"
              startDate={f.created_from ?? ""}
              endDate={f.created_to ?? ""}
              onRangeChange={({ from, to }) =>
                setF({ created_from: from || null, created_to: to || null })
              }
            />
          </div>
          {filterable.length > 0 && (
            <div className="space-y-2">
              <p className="text-muted-foreground text-sm">Custom fields</p>
              {filterable.map((field) => (
                <Field key={field.id} label={field.label}>
                  <CustomFieldFilter
                    field={field}
                    value={f.cf?.[field.key] ?? ""}
                    onChange={(val) =>
                      setF({ cf: { ...f.cf, [field.key]: val || undefined } })
                    }
                  />
                </Field>
              ))}
            </div>
          )}
        </PopoverContent>
      </Popover>

      {activeCount > 0 && (
        <Button
          variant="ghost"
          size="sm"
          onClick={onClear}
          className="text-muted-foreground gap-1.5"
        >
          <X className="size-3.5" /> Clear
        </Button>
      )}
      <div className="ml-auto">
        <ViewToggle view={view} setView={setView} />
      </div>
    </div>
  );
}

function Field({ label, children }) {
  return (
    <div className="space-y-1">
      <Label className="text-xs">{label}</Label>
      {children}
    </div>
  );
}

function CustomFieldFilter({ field, value, onChange }) {
  if (["select", "radio", "multi_select"].includes(field.field_type)) {
    return (
      <SimpleSelect
        value={value || null}
        onChange={(v) => onChange(v ?? "")}
        emptyLabel="Any"
        options={(field.options ?? []).map((o) => ({ value: o, label: o }))}
      />
    );
  }
  if (field.field_type === "checkbox") {
    return (
      <SimpleSelect
        value={value || null}
        onChange={(v) => onChange(v ?? "")}
        emptyLabel="Any"
        options={[
          { value: "true", label: "Yes" },
          { value: "false", label: "No" },
        ]}
      />
    );
  }
  const type =
    field.field_type === "number"
      ? "number"
      : field.field_type === "date"
        ? "date"
        : "text";
  return (
    <Input
      type={type}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      placeholder="Equals…"
    />
  );
}
