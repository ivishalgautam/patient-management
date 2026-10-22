"use client";
import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { Loader2, Plus, Trash2, X } from "lucide-react";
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
import { SimpleSelect } from "@/features/leads/components/shared";
import { useCreateInvoice } from "@/hooks/use-accounts";
import {
  getInvoiceDraft,
  getPatientTreatments,
  searchClinicPatients,
} from "@/services/accounts-service";
import { cn } from "@/lib/utils";
import { money, todayIso } from "../lib";
import { DatePicker } from "@/components/ui/date-picker";

function useDebounced(value, ms = 300) {
  const [v, setV] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setV(value), ms);
    return () => clearTimeout(t);
  }, [value, ms]);
  return v;
}

const emptyItem = () => ({ description: "", quantity: 1, unit_price: "" });

// New invoice: pick a patient, optionally one of their treatments (fills the
// line from the treatment plan), edit lines, discount and GST.
export default function InvoiceFormDialog({ open, onOpenChange, clinic }) {
  const router = useRouter();
  const [search, setSearch] = useState("");
  const q = useDebounced(search);
  const [patient, setPatient] = useState(null);
  const [treatmentId, setTreatmentId] = useState(null);
  const [items, setItems] = useState([emptyItem()]);
  const [discount, setDiscount] = useState("");
  const [taxPercent, setTaxPercent] = useState("0");
  const [issueDate, setIssueDate] = useState(todayIso());
  const [dueDate, setDueDate] = useState("");
  const [notes, setNotes] = useState("");
  const create = useCreateInvoice({
    onSuccess: (res) => {
      onOpenChange(false);
      router.push(`/accounts/invoices/${res.data.id}`);
    },
  });

  useEffect(() => {
    if (!open) return;
    setSearch("");
    setPatient(null);
    setTreatmentId(null);
    setItems([emptyItem()]);
    setDiscount("");
    setTaxPercent("0");
    setIssueDate(todayIso());
    setDueDate("");
    setNotes("");
  }, [open]);

  const { data: patients = [] } = useQuery({
    queryKey: ["invoice-patients", clinic?.id, q],
    queryFn: () =>
      searchClinicPatients(clinic.id, q).then((r) => r.data?.users ?? []),
    enabled: open && !!clinic && !patient,
  });
  const { data: treatments = [] } = useQuery({
    queryKey: ["invoice-treatments", patient?.patient_id, clinic?.id],
    queryFn: () =>
      getPatientTreatments(patient.patient_id, clinic.id).then(
        (r) => r.data?.treatments ?? [],
      ),
    enabled: open && !!patient && !!clinic,
  });

  const pickTreatment = async (id) => {
    setTreatmentId(id);
    if (!id) return;
    const draft = await getInvoiceDraft(id).then((r) => r.data);
    setItems(
      draft.items.map((i) => ({ ...i, unit_price: String(i.unit_price) })),
    );
  };

  const totals = useMemo(() => {
    const subtotal = items.reduce(
      (s, i) => s + (Number(i.quantity) || 0) * (Number(i.unit_price) || 0),
      0,
    );
    const d = Math.min(Number(discount) || 0, subtotal);
    const tax = Math.round(((subtotal - d) * (Number(taxPercent) || 0)) / 100);
    return { subtotal, discount: d, tax, total: subtotal - d + tax };
  }, [items, discount, taxPercent]);

  const updateItem = (i, patch) =>
    setItems((cur) => cur.map((it, j) => (j === i ? { ...it, ...patch } : it)));
  const valid =
    patient &&
    items.length &&
    items.every(
      (i) =>
        i.description.trim() &&
        Number(i.quantity) >= 1 &&
        i.unit_price !== "" &&
        Number(i.unit_price) >= 0,
    ) &&
    (Number(discount) || 0) <= totals.subtotal;

  const submit = () =>
    create.mutate({
      clinic_id: clinic.id,
      patient_id: patient.patient_id,
      treatment_id: treatmentId,
      issue_date: issueDate,
      due_date: dueDate || null,
      items: items.map((i) => ({
        description: i.description.trim(),
        quantity: Number(i.quantity),
        unit_price: Math.round(Number(i.unit_price)),
      })),
      discount: Math.round(Number(discount) || 0),
      tax_percent: Number(taxPercent) || 0,
      notes: notes || null,
    });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[92vh] overflow-y-auto sm:max-w-3xl">
        <DialogHeader>
          <DialogTitle>New invoice</DialogTitle>
          <DialogDescription>
            Linking a treatment fills the line from its plan and tracks what the
            patient has paid.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-5">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="inv-patient">Patient</Label>
              {patient ? (
                <div className="bg-muted/50 flex items-center justify-between rounded-lg border px-3 py-2 text-sm">
                  <span>
                    <span className="font-medium capitalize">
                      {patient.fullname}
                    </span>
                    <span className="text-muted-foreground ml-2 font-mono text-xs">
                      {patient.mobile_number}
                    </span>
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setPatient(null);
                      setTreatmentId(null);
                    }}
                    aria-label="Change patient"
                  >
                    <X className="size-4" />
                  </button>
                </div>
              ) : (
                <>
                  <Input
                    id="inv-patient"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Search name or phone"
                    autoComplete="off"
                  />
                  <ul className="max-h-44 overflow-y-auto rounded-lg border">
                    {patients.map((p) => (
                      <li key={p.patient_id}>
                        <button
                          type="button"
                          onClick={() => setPatient(p)}
                          className="hover:bg-muted flex w-full items-center justify-between px-3 py-1.5 text-left text-sm"
                        >
                          <span className="capitalize">{p.fullname}</span>
                          <span className="text-muted-foreground font-mono text-xs">
                            {p.mobile_number}
                          </span>
                        </button>
                      </li>
                    ))}
                    {!patients.length && (
                      <li className="text-muted-foreground px-3 py-2 text-xs">
                        No patients found
                      </li>
                    )}
                  </ul>
                </>
              )}
            </div>
            <div className="space-y-1.5">
              <Label>Treatment (optional)</Label>
              <SimpleSelect
                value={treatmentId}
                onChange={pickTreatment}
                emptyLabel={
                  patient ? "Not linked to a treatment" : "Pick a patient first"
                }
                options={treatments.map((t) => ({
                  value: t.id,
                  label: `${t.service_name} · ${new Date(t.created_at).toLocaleDateString("en-IN")}`,
                }))}
              />
              <div className="grid grid-cols-2 gap-2 pt-2">
                <div className="space-y-1">
                  <Label htmlFor="inv-issue" className="text-xs">
                    Invoice date
                  </Label>
                  <DatePicker
                    id="inv-issue"
                    value={issueDate}
                    onChange={setIssueDate}
                  />
                </div>
                <div className="space-y-1">
                  <Label htmlFor="inv-due" className="text-xs">
                    Due date
                  </Label>
                  <DatePicker
                    id="inv-due"
                    value={dueDate}
                    min={issueDate}
                    onChange={setDueDate}
                    clearable
                  />
                </div>
              </div>
            </div>
          </div>

          <div className="space-y-2">
            <div className="text-muted-foreground hidden grid-cols-[1fr_80px_120px_110px_36px] gap-2 px-1 text-xs sm:grid">
              <span>Description</span>
              <span>Qty</span>
              <span>Rate (₹)</span>
              <span className="text-right">Amount</span>
              <span />
            </div>
            {items.map((item, i) => (
              <div
                key={i}
                className="grid grid-cols-[1fr_80px] gap-2 sm:grid-cols-[1fr_80px_120px_110px_36px]"
              >
                <Input
                  value={item.description}
                  onChange={(e) =>
                    updateItem(i, { description: e.target.value })
                  }
                  placeholder="e.g. Root canal treatment"
                  aria-label="Description"
                />
                <Input
                  type="number"
                  min={1}
                  value={item.quantity}
                  onChange={(e) => updateItem(i, { quantity: e.target.value })}
                  aria-label="Quantity"
                />
                <Input
                  type="number"
                  min={0}
                  value={item.unit_price}
                  onChange={(e) =>
                    updateItem(i, { unit_price: e.target.value })
                  }
                  aria-label="Rate"
                />
                <span className="flex items-center justify-end text-sm tabular-nums">
                  {money(
                    (Number(item.quantity) || 0) *
                      (Number(item.unit_price) || 0),
                  )}
                </span>
                <Button
                  variant="ghost"
                  size="icon"
                  disabled={items.length === 1}
                  onClick={() => setItems(items.filter((_, j) => j !== i))}
                  aria-label="Remove line"
                >
                  <Trash2 className="size-4" />
                </Button>
              </div>
            ))}
            <Button
              variant="outline"
              size="sm"
              onClick={() => setItems([...items, emptyItem()])}
              disabled={items.length >= 50}
            >
              <Plus className="size-4" /> Add line
            </Button>
          </div>

          <div className="grid gap-4 sm:grid-cols-[1fr_280px]">
            <div className="space-y-1.5">
              <Label htmlFor="inv-notes">Notes on the invoice</Label>
              <Textarea
                id="inv-notes"
                rows={4}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="e.g. Thank you for visiting"
              />
            </div>
            <div className="bg-muted/40 space-y-2 rounded-xl border p-3 text-sm">
              <Row label="Subtotal" value={money(totals.subtotal)} />
              <div className="flex items-center justify-between gap-2">
                <Label htmlFor="inv-discount" className="font-normal">
                  Discount (₹)
                </Label>
                <Input
                  id="inv-discount"
                  type="number"
                  min={0}
                  className="h-8 w-28 text-right"
                  value={discount}
                  onChange={(e) => setDiscount(e.target.value)}
                />
              </div>
              <div className="flex items-center justify-between gap-2">
                <Label className="font-normal">GST</Label>
                <SimpleSelect
                  className="h-8 w-28"
                  value={taxPercent}
                  onChange={(v) => setTaxPercent(v ?? "0")}
                  options={["0", "5", "12", "18"].map((r) => ({
                    value: r,
                    label: r === "0" ? "None" : `${r}%`,
                  }))}
                />
              </div>
              {totals.tax > 0 && (
                <Row label={`GST ${taxPercent}%`} value={money(totals.tax)} />
              )}
              <div
                className={cn(
                  "flex justify-between border-t pt-2 text-base font-semibold",
                )}
              >
                <span>Total</span>
                <span className="tabular-nums">{money(totals.total)}</span>
              </div>
            </div>
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button disabled={!valid || create.isLoading} onClick={submit}>
            {create.isLoading && <Loader2 className="size-4 animate-spin" />}{" "}
            Issue invoice
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function Row({ label, value }) {
  return (
    <div className="flex justify-between">
      <span className="text-muted-foreground">{label}</span>
      <span className="tabular-nums">{value}</span>
    </div>
  );
}
