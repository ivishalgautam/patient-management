"use client";
import { useState } from "react";
import { Loader2, Pencil, Plus, Sparkles, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { SimpleSelect } from "@/features/leads/components/shared";
import {
  useAddCommonMedicines,
  useDeleteMedicine,
  useDeleteTemplate,
  useMedicines,
  usePrescriptionTemplates,
  useSaveMedicine,
  useSaveTemplate,
} from "@/hooks/use-medicines";
import { FORMS, FREQUENCIES, dosageText, frequencyLabel } from "../lib";

const NONE = "__none";

export default function MedicinesPage() {
  const medicines = useMedicines();
  const templates = usePrescriptionTemplates();
  const addCommon = useAddCommonMedicines();
  const [q, setQ] = useState("");
  const [editing, setEditing] = useState(null);
  const [renaming, setRenaming] = useState(null);
  const [confirm, setConfirm] = useState(null);
  const delMedicine = useDeleteMedicine({ onSuccess: () => setConfirm(null) });
  const delTemplate = useDeleteTemplate({ onSuccess: () => setConfirm(null) });

  const list = (medicines.data ?? []).filter((m) => !q || `${m.name} ${m.composition ?? ""}`.toLowerCase().includes(q.toLowerCase()));

  return (
    <div className="grid gap-6 xl:grid-cols-[1fr_380px]">
      <section className="rounded-xl border bg-card">
        <header className="flex flex-wrap items-center gap-3 border-b p-4">
          <div className="mr-auto">
            <h2 className="font-semibold">Medicines</h2>
            <p className="text-sm text-muted-foreground">Picking one in a prescription fills in its usual dose.</p>
          </div>
          <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search" className="h-9 w-48" />
          <Button variant="outline" onClick={() => addCommon.mutate()} disabled={addCommon.isLoading}>
            {addCommon.isLoading ? <Loader2 className="animate-spin" /> : <Sparkles />}
            Add common dental medicines
          </Button>
          <Button onClick={() => setEditing({})}>
            <Plus /> Add medicine
          </Button>
        </header>
        {medicines.isLoading ? (
          <p className="p-6 text-sm text-muted-foreground">Loading…</p>
        ) : list.length ? (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="text-left text-xs text-muted-foreground">
                <tr className="border-b">
                  <th className="px-4 py-2 font-medium">Medicine</th>
                  <th className="px-4 py-2 font-medium">Usual dose</th>
                  <th className="px-4 py-2 font-medium">Notes</th>
                  <th className="w-24" />
                </tr>
              </thead>
              <tbody>
                {list.map((m) => (
                  <tr key={m.id} className="border-b last:border-0">
                    <td className="px-4 py-2.5">
                      <p className="font-medium">{m.name}</p>
                      <p className="text-xs text-muted-foreground">{[m.form, m.composition].filter(Boolean).join(" · ")}</p>
                    </td>
                    <td className="whitespace-nowrap px-4 py-2.5">
                      {[dosageText(m.dosage), m.frequency ? frequencyLabel(m.frequency).split(" · ")[0] : null, m.duration ? `${m.duration} days` : null]
                        .filter(Boolean)
                        .join(" · ") || "–"}
                    </td>
                    <td className="max-w-72 px-4 py-2.5 text-muted-foreground">{m.notes || "–"}</td>
                    <td className="px-2 text-right">
                      <Button size="icon" variant="ghost" aria-label={`Edit ${m.name}`} onClick={() => setEditing(m)}>
                        <Pencil />
                      </Button>
                      <Button size="icon" variant="ghost" aria-label={`Delete ${m.name}`} onClick={() => setConfirm({ kind: "medicine", item: m })}>
                        <Trash2 />
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="p-8 text-center text-sm text-muted-foreground">
            {q ? "No medicine matches." : "No medicines yet. Add the common dental ones to start, then edit them to suit you."}
          </div>
        )}
      </section>

      <section className="h-fit rounded-xl border bg-card">
        <header className="border-b p-4">
          <h2 className="font-semibold">Prescription templates</h2>
          <p className="text-sm text-muted-foreground">Save one from any prescription with “Save as template”.</p>
        </header>
        {templates.data?.length ? (
          <ul>
            {templates.data.map((t) => (
              <li key={t.id} className="flex items-start gap-2 border-b p-4 last:border-0">
                <div className="min-w-0 flex-1">
                  <p className="font-medium">{t.name}</p>
                  <p className="text-xs text-muted-foreground">{t.items.map((i) => i.medicine_name).join(", ")}</p>
                </div>
                <Button size="icon" variant="ghost" aria-label={`Rename ${t.name}`} onClick={() => setRenaming(t)}>
                  <Pencil />
                </Button>
                <Button size="icon" variant="ghost" aria-label={`Delete ${t.name}`} onClick={() => setConfirm({ kind: "template", item: t })}>
                  <Trash2 />
                </Button>
              </li>
            ))}
          </ul>
        ) : (
          <p className="p-6 text-sm text-muted-foreground">No templates yet.</p>
        )}
      </section>

      {editing ? <MedicineDialog medicine={editing} onClose={() => setEditing(null)} /> : null}
      {renaming ? <RenameDialog template={renaming} onClose={() => setRenaming(null)} /> : null}

      <AlertDialog open={!!confirm} onOpenChange={(o) => !o && setConfirm(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete {confirm?.item.name}?</AlertDialogTitle>
            <AlertDialogDescription>
              {confirm?.kind === "medicine" ? "Prescriptions already written keep it." : "Prescriptions already written are not affected."}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={(e) => {
                e.preventDefault();
                (confirm.kind === "medicine" ? delMedicine : delTemplate).mutate(confirm.item.id);
              }}
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

function MedicineDialog({ medicine, onClose }) {
  const [form, setForm] = useState({
    name: medicine.name ?? "",
    composition: medicine.composition ?? "",
    form: medicine.form ?? null,
    dosage: medicine.dosage ?? "",
    frequency: medicine.frequency ?? null,
    tablet_amount: medicine.tablet_amount ?? 1,
    duration: medicine.duration ?? "",
    notes: medicine.notes ?? "",
  });
  const save = useSaveMedicine({ onSuccess: onClose });
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e?.target ? e.target.value : e }));
  const submit = (e) => {
    e.preventDefault();
    save.mutate({
      id: medicine.id,
      ...form,
      tablet_amount: Number(form.tablet_amount) || null,
      duration: Number(form.duration) || null,
    });
  };

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>{medicine.id ? "Edit medicine" : "Add medicine"}</DialogTitle>
        </DialogHeader>
        <form onSubmit={submit} className="grid grid-cols-2 gap-3">
          <Field label="Name" className="col-span-2">
            <Input value={form.name} onChange={set("name")} required autoFocus placeholder="e.g. Amoxicillin 500" />
          </Field>
          <Field label="Composition" className="col-span-2">
            <Input value={form.composition} onChange={set("composition")} placeholder="e.g. Amoxicillin 500 mg" />
          </Field>
          <Field label="Form">
            <SimpleSelect value={form.form ?? NONE} emptyValue={NONE} emptyLabel="Not set" options={FORMS.map((f) => ({ value: f, label: f }))} onChange={set("form")} />
          </Field>
          <Field label="Dosage">
            <Input value={form.dosage} onChange={set("dosage")} placeholder="e.g. 500mg" />
          </Field>
          <Field label="When">
            <SimpleSelect value={form.frequency ?? NONE} emptyValue={NONE} emptyLabel="Not set" options={FREQUENCIES} onChange={set("frequency")} />
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Qty each time">
              <Input type="number" min={1} value={form.tablet_amount} onChange={set("tablet_amount")} />
            </Field>
            <Field label="Days">
              <Input type="number" min={1} value={form.duration} onChange={set("duration")} />
            </Field>
          </div>
          <Field label="Instructions" className="col-span-2">
            <Input value={form.notes} onChange={set("notes")} placeholder="e.g. After food" />
          </Field>
          <DialogFooter className="col-span-2 mt-2">
            <Button type="button" variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" disabled={save.isLoading || !form.name.trim()}>
              {save.isLoading && <Loader2 className="animate-spin" />}
              Save
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function RenameDialog({ template, onClose }) {
  const [name, setName] = useState(template.name);
  const save = useSaveTemplate({ onSuccess: onClose });
  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-sm">
        <DialogHeader>
          <DialogTitle>Rename template</DialogTitle>
        </DialogHeader>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            save.mutate({ id: template.id, name, items: template.items });
          }}
          className="space-y-4"
        >
          <Input value={name} onChange={(e) => setName(e.target.value)} autoFocus />
          <DialogFooter>
            <Button type="submit" disabled={save.isLoading || !name.trim()}>
              Save
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function Field({ label, className, children }) {
  return (
    <div className={`space-y-1 ${className ?? ""}`}>
      <Label className="text-xs">{label}</Label>
      {children}
    </div>
  );
}
