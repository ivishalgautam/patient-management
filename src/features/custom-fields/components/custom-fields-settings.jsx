"use client";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  useArchiveCustomField,
  useCreateCustomField,
  useCustomFields,
  useUpdateCustomField,
} from "@/hooks/use-leads-module";
import { SimpleSelect } from "@/features/leads/components/shared";

const TYPES = [
  ["text", "Text"],
  ["textarea", "Long text"],
  ["number", "Number"],
  ["date", "Date"],
  ["dropdown", "Dropdown"],
  ["multi_select", "Multi-select"],
  ["checkbox", "Checkbox"],
  ["phone", "Phone"],
  ["email", "Email"],
  ["url", "URL"],
];
const typeLabel = Object.fromEntries(TYPES);
const hasOptions = (type) => type === "dropdown" || type === "multi_select";

export default function CustomFieldsSettings() {
  const [showArchived, setShowArchived] = useState(false);
  const { data: fields = [] } = useCustomFields({ include_archived: showArchived });
  const create = useCreateCustomField();
  const update = useUpdateCustomField();
  const archive = useArchiveCustomField();
  const [draft, setDraft] = useState({ label: "", field_type: "text", options: "", is_filterable: false });

  const submit = () =>
    create.mutate(
      {
        label: draft.label.trim(),
        field_type: draft.field_type,
        is_filterable: draft.is_filterable,
        options: hasOptions(draft.field_type) ? draft.options.split(",").map((o) => o.trim()).filter(Boolean) : [],
      },
      { onSuccess: () => setDraft({ label: "", field_type: "text", options: "", is_filterable: false }) },
    );

  return (
    <div className="space-y-6">
      <div className="grid gap-3 rounded-md border p-4 md:grid-cols-5">
        <div className="space-y-1.5 md:col-span-2">
          <Label htmlFor="cf-label">Label</Label>
          <Input id="cf-label" value={draft.label} onChange={(e) => setDraft({ ...draft, label: e.target.value })} placeholder="e.g. Budget" />
        </div>
        <div className="space-y-1.5">
          <Label>Type</Label>
          <SimpleSelect
            value={draft.field_type}
            onChange={(v) => setDraft({ ...draft, field_type: v ?? "text" })}
            options={TYPES.map(([value, label]) => ({ value, label }))}
          />
        </div>
        <div className="flex items-end gap-2">
          <Switch id="cf-filter" checked={draft.is_filterable} onCheckedChange={(v) => setDraft({ ...draft, is_filterable: v })} />
          <Label htmlFor="cf-filter" className="pb-2">
            Filterable
          </Label>
        </div>
        <div className="flex items-end">
          <Button className="w-full" disabled={!draft.label.trim() || create.isLoading} onClick={submit}>
            Add field
          </Button>
        </div>
        {hasOptions(draft.field_type) && (
          <div className="space-y-1.5 md:col-span-5">
            <Label htmlFor="cf-options">Options (comma separated)</Label>
            <Input id="cf-options" value={draft.options} onChange={(e) => setDraft({ ...draft, options: e.target.value })} />
          </div>
        )}
      </div>

      <div className="flex items-center gap-2 text-sm">
        <Switch id="cf-archived" checked={showArchived} onCheckedChange={setShowArchived} />
        <Label htmlFor="cf-archived">Show archived</Label>
      </div>

      <div className="rounded-md border bg-card">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Label</TableHead>
              <TableHead>Key</TableHead>
              <TableHead>Type</TableHead>
              <TableHead>Options</TableHead>
              <TableHead>Filterable</TableHead>
              <TableHead />
            </TableRow>
          </TableHeader>
          <TableBody>
            {fields.map((f) => (
              <TableRow key={f.id} className={f.archived_at ? "text-muted-foreground/70" : ""}>
                <TableCell className="font-medium">{f.label}</TableCell>
                <TableCell className="font-mono text-xs">{f.key}</TableCell>
                <TableCell>{typeLabel[f.field_type]}</TableCell>
                <TableCell className="max-w-xs truncate text-xs">{f.options.join(", ")}</TableCell>
                <TableCell>
                  <Switch
                    checked={f.is_filterable}
                    disabled={!!f.archived_at}
                    onCheckedChange={(v) => update.mutate({ id: f.id, is_filterable: v })}
                    aria-label={`Filter by ${f.label}`}
                  />
                </TableCell>
                <TableCell className="text-right">
                  <Button size="sm" variant="ghost" onClick={() => archive.mutate({ id: f.id, archived: !f.archived_at })}>
                    {f.archived_at ? "Restore" : "Archive"}
                  </Button>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
