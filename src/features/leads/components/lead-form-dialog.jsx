"use client";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  useCreateLead,
  useCustomFields,
  usePipelines,
  useUpdateLead,
} from "@/hooks/use-leads-module";
import { CustomFieldInput, LEAD_SOURCES, NONE, OwnerSelect, SimpleSelect } from "./shared";

const empty = {
  full_name: "",
  phone: "",
  email: "",
  source: "Walk-in",
  notes: "",
  pipeline_id: null,
  stage_id: null,
  owner_id: null,
  tags: "",
  custom_fields: {},
};

// Create (lead = undefined) or edit a lead.
export default function LeadFormDialog({ open, onOpenChange, lead, defaultPipelineId, onSaved }) {
  const { data: pipelines = [] } = usePipelines();
  const { data: fields = [] } = useCustomFields();
  const [form, setForm] = useState(empty);
  const [duplicates, setDuplicates] = useState(null);
  const create = useCreateLead();
  const update = useUpdateLead();
  const editing = !!lead;

  useEffect(() => {
    if (!open) return;
    setDuplicates(null);
    setForm(
      lead
        ? {
            ...empty,
            full_name: lead.full_name ?? "",
            phone: lead.phone ?? "",
            email: lead.email ?? "",
            source: lead.source ?? "Walk-in",
            notes: lead.notes ?? "",
            tags: (lead.tags ?? []).map((t) => t.name).join(", "),
            custom_fields: lead.custom_fields ?? {},
          }
        : { ...empty, pipeline_id: defaultPipelineId ?? null },
    );
  }, [open, lead, defaultPipelineId]);

  const set = (key) => (value) => setForm((f) => ({ ...f, [key]: value }));
  const pipeline = pipelines.find((p) => p.id === form.pipeline_id) ?? pipelines.find((p) => p.is_default);

  const submit = async (force = false) => {
    const body = {
      full_name: form.full_name.trim(),
      phone: form.phone.trim() || null,
      email: form.email.trim() || null,
      source: form.source,
      notes: form.notes.trim() || null,
      tags: form.tags.split(",").map((t) => t.trim()).filter(Boolean),
      custom_fields: form.custom_fields,
    };
    try {
      const res = editing
        ? await update.mutateAsync({ id: lead.id, ...body })
        : await create.mutateAsync({
            ...body,
            pipeline_id: pipeline?.id,
            ...(form.stage_id ? { stage_id: form.stage_id } : {}),
            ...(form.owner_id ? { owner_id: form.owner_id } : {}),
            force,
          });
      onOpenChange(false);
      onSaved?.(res.data);
    } catch (error) {
      if (error?.code === "DUPLICATE_LEAD") setDuplicates(error.details?.duplicates ?? []);
    }
  };

  const saving = create.isLoading || update.isLoading;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] max-w-2xl overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{editing ? "Edit lead" : "New lead"}</DialogTitle>
          <DialogDescription>Phone or email is required. Duplicates are checked by both.</DialogDescription>
        </DialogHeader>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="space-y-1.5 sm:col-span-2">
            <Label htmlFor="lead-name">Full name</Label>
            <Input id="lead-name" value={form.full_name} onChange={(e) => set("full_name")(e.target.value)} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="lead-phone">Phone</Label>
            <Input id="lead-phone" type="tel" value={form.phone} onChange={(e) => set("phone")(e.target.value)} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="lead-email">Email</Label>
            <Input id="lead-email" type="email" value={form.email} onChange={(e) => set("email")(e.target.value)} />
          </div>
          <div className="space-y-1.5">
            <Label>Source</Label>
            <SimpleSelect
              value={form.source}
              onChange={(v) => set("source")(v ?? "Walk-in")}
              options={LEAD_SOURCES.map((s) => ({ value: s, label: s }))}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="lead-tags">Tags</Label>
            <Input id="lead-tags" placeholder="VIP, Campaign Oct" value={form.tags} onChange={(e) => set("tags")(e.target.value)} />
          </div>

          {!editing && (
            <>
              <div className="space-y-1.5">
                <Label>Pipeline</Label>
                <SimpleSelect
                  value={pipeline?.id}
                  onChange={(v) => setForm((f) => ({ ...f, pipeline_id: v, stage_id: null }))}
                  options={pipelines.map((p) => ({ value: p.id, label: p.name }))}
                />
              </div>
              <div className="space-y-1.5">
                <Label>Stage</Label>
                <SimpleSelect
                  value={form.stage_id}
                  onChange={set("stage_id")}
                  emptyValue={NONE}
                  emptyLabel="First stage"
                  options={(pipeline?.stages ?? []).map((s) => ({ value: s.id, label: s.name }))}
                />
              </div>
              <div className="space-y-1.5 sm:col-span-2">
                <Label>Owner</Label>
                <OwnerSelect value={form.owner_id} onChange={set("owner_id")} emptyLabel="Automatic (round robin / me)" />
              </div>
            </>
          )}

          {fields.map((field) => (
            <div key={field.id} className={field.field_type === "multi_select" || field.field_type === "textarea" ? "space-y-1.5 sm:col-span-2" : "space-y-1.5"}>
              <Label htmlFor={`cf-${field.key}`}>{field.label}</Label>
              <CustomFieldInput
                id={`cf-${field.key}`}
                field={field}
                value={form.custom_fields[field.key]}
                onChange={(v) => setForm((f) => ({ ...f, custom_fields: { ...f.custom_fields, [field.key]: v } }))}
              />
            </div>
          ))}

          <div className="space-y-1.5 sm:col-span-2">
            <Label htmlFor="lead-notes">Notes</Label>
            <Textarea id="lead-notes" rows={3} value={form.notes} onChange={(e) => set("notes")(e.target.value)} />
          </div>
        </div>

        {duplicates?.length > 0 && (
          <div className="rounded-md border border-amber-500/30 bg-amber-500/10 p-3 text-sm">
            <p className="font-medium text-amber-700 dark:text-amber-300">A lead with this phone or email already exists:</p>
            <ul className="mt-1 list-disc pl-5 text-amber-700 dark:text-amber-300">
              {duplicates.map((d) => (
                <li key={d.id}>
                  <a className="underline" href={`/leads/${d.id}`}>
                    {d.full_name}
                  </a>{" "}
                  ({d.matched_on}, {d.status})
                </li>
              ))}
            </ul>
          </div>
        )}

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          {duplicates?.length > 0 && !editing && (
            <Button variant="secondary" disabled={saving} onClick={() => submit(true)}>
              Create anyway
            </Button>
          )}
          <Button disabled={saving || !form.full_name.trim()} onClick={() => submit(false)}>
            {saving ? "Saving…" : editing ? "Save" : "Create lead"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
