"use client";
import { useEffect, useState } from "react";
import { Controller, useFieldArray, useForm } from "react-hook-form";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "@/lib/toast";
import { BookmarkPlus, Loader2, Plus, X } from "lucide-react";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import Spinner from "@/components/shared/spinner";
import CommandMenu from "@/components/command-menu";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { createPrescription, fetchPrescription } from "@/services/treatment-service";
import { treatmentPrescriptionSchema } from "@/schemas/prescription";
import { useMedicines, usePrescriptionTemplates, useSaveTemplate } from "@/hooks/use-medicines";
import { FREQUENCIES, rowFromMedicine } from "@/features/prescriptions/lib";

const blankRow = () => ({ medicine_name: "", dosage: "", tablet_amount: 1, frequency: "1-0-1", duration: 3, notes: "" });
const isBlank = (row) => !row?.medicine_name?.trim();

export default function PrescriptionForm({ type = "create", treatmentId, updateMutation, closeDialog, id }) {
  const queryClient = useQueryClient();
  const medicines = useMedicines();
  const templates = usePrescriptionTemplates();
  const {
    register,
    handleSubmit,
    formState: { errors },
    setValue,
    getValues,
    control,
  } = useForm({
    resolver: zodResolver(treatmentPrescriptionSchema),
    defaultValues: { treatment_id: treatmentId, data: [blankRow()] },
  });
  const { fields, append, remove, replace } = useFieldArray({ control, name: "data" });

  const { data, isLoading, isError, error } = useQuery({
    queryFn: () => fetchPrescription(id),
    queryKey: [`prescription-${id}`],
    enabled: !!id && type === "edit",
  });

  const createMutation = useMutation({
    mutationFn: createPrescription,
    onError: (e) => toast.error(e?.message || "Couldn't save the prescription."),
    onSuccess: () => {
      queryClient.invalidateQueries([`prescriptions-${treatmentId}`]);
      closeDialog(false);
    },
  });

  useEffect(() => {
    if (data) replace(data.data);
  }, [data, replace]);

  // Picking a library medicine by its exact name fills the rest of the row.
  const onMedicineName = (index, name) => {
    const med = (medicines.data ?? []).find((m) => m.name.toLowerCase() === name.trim().toLowerCase());
    if (!med) return;
    const row = rowFromMedicine(med);
    for (const key of ["dosage", "tablet_amount", "frequency", "duration", "notes"]) {
      setValue(`data.${index}.${key}`, row[key], { shouldValidate: false });
    }
  };

  const applyTemplate = (templateId) => {
    const t = templates.data?.find((x) => x.id === templateId);
    if (!t) return;
    const kept = getValues("data").filter((r) => !isBlank(r));
    replace([...kept, ...t.items.map((i) => ({ ...blankRow(), ...i, notes: i.notes ?? "" }))]);
    toast.success(`Added “${t.name}”.`);
  };

  const onSubmit = (values) => {
    const payload = { treatment_id: treatmentId, data: values.data.map((r) => ({ ...r, notes: r.notes || undefined })) };
    if (type === "edit") updateMutation.mutate(payload);
    else createMutation.mutate(payload);
  };

  if (type === "edit" && isLoading) return <Spinner />;
  if (type === "edit" && isError) return error?.message ?? "error";
  const saving = createMutation.isLoading || updateMutation?.isLoading;

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="w-full space-y-4 text-left">
      <datalist id="medicine-names">
        {(medicines.data ?? []).map((m) => (
          <option key={m.id} value={m.name}>
            {[m.form, m.composition].filter(Boolean).join(" · ")}
          </option>
        ))}
      </datalist>

      <div className="flex flex-wrap items-center gap-2">
        <div className="w-64">
          <CommandMenu
            data={(templates.data ?? []).map((t) => ({ value: t.id, label: t.name }))}
            value=""
            onChange={applyTemplate}
            placeholder={templates.data?.length ? "Add from a template" : "No templates yet"}
            clearable={false}
          />
        </div>
        <SaveTemplate getRows={() => getValues("data").filter((r) => !isBlank(r))} />
        {!medicines.data?.length && !medicines.isLoading ? (
          <a href="/settings/medicines" className="text-sm text-muted-foreground underline underline-offset-4">
            Set up your medicine list
          </a>
        ) : null}
      </div>

      <ScrollArea className="h-96">
        <div className="space-y-3 pr-3">
          {fields.map((item, ind) => {
            const rowErrors = errors?.data?.[ind];
            const nameField = register(`data.${ind}.medicine_name`);
            return (
              <div key={item.id} className="grid grid-cols-2 items-start gap-2 rounded-lg border p-3 md:grid-cols-[minmax(200px,2fr)_110px_190px_80px_80px_minmax(160px,2fr)_36px]">
                <Cell label="Medicine" error={rowErrors?.medicine_name?.message} className="col-span-2 md:col-span-1">
                  <Input
                    list="medicine-names"
                    placeholder="Type or pick"
                    autoComplete="off"
                    {...nameField}
                    onChange={(e) => {
                      nameField.onChange(e);
                      onMedicineName(ind, e.target.value);
                    }}
                  />
                </Cell>
                <Cell label="Dosage" error={rowErrors?.dosage?.message}>
                  <Input placeholder="500mg" {...register(`data.${ind}.dosage`)} />
                </Cell>
                <Cell label="When" error={rowErrors?.frequency?.message}>
                  <Controller
                    control={control}
                    name={`data.${ind}.frequency`}
                    render={({ field }) => (
                      <CommandMenu data={FREQUENCIES} value={field.value ?? ""} onChange={field.onChange} placeholder="When" clearable={false} />
                    )}
                  />
                </Cell>
                <Cell label="Qty" error={rowErrors?.tablet_amount?.message}>
                  <Input type="number" min={1} {...register(`data.${ind}.tablet_amount`, { valueAsNumber: true })} />
                </Cell>
                <Cell label="Days" error={rowErrors?.duration?.message}>
                  <Input type="number" min={1} {...register(`data.${ind}.duration`, { valueAsNumber: true })} />
                </Cell>
                <Cell label="Instructions" error={rowErrors?.notes?.message} className="col-span-2 md:col-span-1">
                  <Input placeholder="After food" {...register(`data.${ind}.notes`)} />
                </Cell>
                <Button
                  type="button"
                  size="icon"
                  variant="ghost"
                  className="mt-5"
                  aria-label="Remove this medicine"
                  disabled={fields.length === 1}
                  onClick={() => remove(ind)}
                >
                  <X />
                </Button>
              </div>
            );
          })}
        </div>
      </ScrollArea>

      <div className="flex items-center justify-between gap-2">
        <Button type="button" onClick={() => append(blankRow())} variant="outline">
          <Plus /> Add medicine
        </Button>
        <Button type="submit" disabled={saving}>
          {saving && <Loader2 className="animate-spin" />}
          Save prescription
        </Button>
      </div>
    </form>
  );
}

function Cell({ label, error, className, children }) {
  return (
    <div className={`space-y-1 ${className ?? ""}`}>
      <Label className="text-xs text-muted-foreground">{label}</Label>
      {children}
      {error ? <p className="text-xs text-destructive">{error}</p> : null}
    </div>
  );
}

function SaveTemplate({ getRows }) {
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const save = useSaveTemplate({
    onSuccess: () => {
      setOpen(false);
      setName("");
    },
  });
  const submit = () => {
    const items = getRows().map((r) => ({
      medicine_name: r.medicine_name.trim(),
      dosage: r.dosage ?? "",
      tablet_amount: Number(r.tablet_amount) || 1,
      frequency: r.frequency,
      duration: Number(r.duration) || 1,
      notes: r.notes || null,
    }));
    if (!items.length) return toast.error("Add a medicine first.");
    if (items.some((i) => !i.frequency)) return toast.error("Pick “When” for every medicine first.");
    save.mutate({ name, items });
  };
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button type="button" variant="ghost">
          <BookmarkPlus /> Save as template
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-72 space-y-3">
        <Label className="text-xs">Template name</Label>
        <Input
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="e.g. After extraction"
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              submit();
            }
          }}
        />
        <Button type="button" className="w-full" disabled={!name.trim() || save.isLoading} onClick={submit}>
          {save.isLoading && <Loader2 className="animate-spin" />}
          Save template
        </Button>
      </PopoverContent>
    </Popover>
  );
}
