"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import {
  CheckCircle2,
  FlaskConical,
  IndianRupee,
  Loader2,
  Plus,
  RotateCcw,
  Search,
  Send,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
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
import { useCurrentClinic } from "@/hooks/use-accounts";
import { useMyAccess } from "@/hooks/use-leads-module";
import {
  useChangeLabStatus,
  useCreateLab,
  useCreateLabOrder,
  useLabOrder,
  useLabOrders,
  useLabs,
  useMarkLabPaid,
  useUpdateLab,
  useWorkTypes,
} from "@/hooks/use-inventory-lab";
import {
  getPatientTreatments,
  searchClinicPatients,
} from "@/services/accounts-service";
import {
  PAYMENT_METHODS,
  formatDay,
  money,
  todayIso,
} from "@/features/accounts/lib";
import { ContactDialog } from "@/features/inventory/components/inventory-page";
import { cn } from "@/lib/utils";
import { DatePicker } from "@/components/ui/date-picker";

const STATUS = {
  draft: { label: "Draft", className: "bg-muted text-muted-foreground" },
  sent: {
    label: "At the lab",
    className: "border-sky-500/30 bg-sky-500/10 text-sky-700 dark:text-sky-300",
  },
  received: {
    label: "Ready to fit",
    className:
      "border-violet-500/30 bg-violet-500/10 text-violet-700 dark:text-violet-300",
  },
  fitted: {
    label: "Fitted",
    className:
      "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300",
  },
  remake: {
    label: "Remake",
    className:
      "border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-300",
  },
  cancelled: {
    label: "Cancelled",
    className: "bg-muted text-muted-foreground line-through",
  },
};
const ACTION = {
  sent: { label: "Mark sent", icon: Send },
  received: { label: "Mark received", icon: CheckCircle2 },
  fitted: { label: "Mark fitted", icon: CheckCircle2 },
  remake: { label: "Send for remake", icon: RotateCcw },
  cancelled: { label: "Cancel order", icon: X },
};
const FILTERS = [
  ["open", "Open"],
  ["overdue", "Overdue"],
  ["received", "Ready to fit"],
  ["unpaid", "Unpaid"],
  ["fitted", "Fitted"],
  [null, "All"],
];

function StatusBadge({ status, overdue }) {
  const s = STATUS[status];
  return (
    <span className="inline-flex items-center gap-1">
      <span
        className={cn(
          "rounded-full border px-2 py-0.5 text-xs font-medium whitespace-nowrap",
          s.className,
        )}
      >
        {s.label}
      </span>
      {overdue && (
        <span className="rounded-full border border-red-500/30 bg-red-500/10 px-2 py-0.5 text-xs font-medium text-red-700 dark:text-red-300">
          Overdue
        </span>
      )}
    </span>
  );
}

function useDebounced(value, ms = 300) {
  const [v, setV] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setV(value), ms);
    return () => clearTimeout(t);
  }, [value, ms]);
  return v;
}

// Dental lab work: orders to outside labs from sent to fitted, and the labs.
export default function LabPage() {
  const [tab, setTab] = useState("orders");
  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-3xl font-bold tracking-tight">Lab work</h2>
        <p className="text-muted-foreground text-sm">
          Crowns, bridges, dentures and aligners sent to outside labs — due
          dates, remakes and lab bills.
        </p>
      </div>
      <div className="flex items-center gap-1 border-b">
        {[
          ["orders", "Orders"],
          ["labs", "Labs"],
        ].map(([key, label]) => (
          <button
            key={key}
            type="button"
            onClick={() => setTab(key)}
            className={cn(
              "-mb-px inline-flex h-9 items-center border-b-2 px-3 text-sm font-medium",
              tab === key
                ? "border-primary text-foreground"
                : "text-muted-foreground hover:text-foreground border-transparent",
            )}
          >
            {label}
          </button>
        ))}
      </div>
      {tab === "orders" ? <Orders /> : <Labs />}
    </div>
  );
}

function Orders() {
  const { clinic } = useCurrentClinic();
  const { can } = useMyAccess();
  const [status, setStatus] = useState("open");
  const [search, setSearch] = useState("");
  const q = useDebounced(search);
  const [creating, setCreating] = useState(false);
  const [openId, setOpenId] = useState(null);
  const { data: res, isLoading } = useLabOrders(
    {
      clinic_id: clinic?.id,
      status: status ?? undefined,
      q: q || undefined,
      limit: 100,
    },
    { enabled: !!clinic },
  );
  const orders = res?.data ?? [];
  const counts = res?.meta?.counts;
  const cards = [
    { label: "Open", value: counts?.open, key: "open" },
    {
      label: "Overdue",
      value: counts?.overdue,
      key: "overdue",
      tone: counts?.overdue ? "text-red-600" : "",
    },
    { label: "Due today", value: counts?.due_today, key: "open" },
    {
      label: "Ready to fit",
      value: counts?.ready_to_fit,
      key: "received",
      tone: counts?.ready_to_fit ? "text-violet-600" : "",
    },
    {
      label: "Unpaid lab bills",
      value: counts ? money(counts.unpaid) : null,
      key: "unpaid",
    },
  ];

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-3 md:grid-cols-5">
        {cards.map((c) => (
          <button
            key={c.label}
            type="button"
            onClick={() => setStatus(c.key)}
            className="bg-card hover:border-primary/40 rounded-2xl border p-4 text-left shadow-xs"
          >
            <p className="text-muted-foreground text-xs">{c.label}</p>
            <p
              className={cn("mt-1 text-2xl font-semibold tabular-nums", c.tone)}
            >
              {c.value ?? "—"}
            </p>
          </button>
        ))}
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <div className="flex flex-wrap gap-1.5">
          {FILTERS.map(([key, label]) => (
            <button
              key={label}
              type="button"
              onClick={() => setStatus(key)}
              className={cn(
                "rounded-full border px-3 py-1 text-xs font-medium",
                status === key
                  ? "border-primary bg-primary/10 text-primary"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              {label}
            </button>
          ))}
        </div>
        <div className="relative min-w-48 flex-1">
          <Search className="text-muted-foreground absolute top-1/2 left-2.5 size-4 -translate-y-1/2" />
          <Input
            className="h-9 pl-8"
            placeholder="Order no., patient or work"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        {can("lab.manage") && (
          <Button onClick={() => setCreating(true)} disabled={!clinic}>
            <Plus className="size-4" /> New lab order
          </Button>
        )}
      </div>

      <div className="bg-card overflow-hidden rounded-2xl border shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-muted/40 text-muted-foreground text-xs">
              <tr className="[&>th]:px-4 [&>th]:py-2.5 [&>th]:text-left [&>th]:font-medium [&>th]:whitespace-nowrap">
                <th>Order</th>
                <th>Patient</th>
                <th>Work</th>
                <th>Lab</th>
                <th>Sent</th>
                <th>Due</th>
                <th className="!text-right">Lab charge</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {isLoading ? (
                <tr>
                  <td
                    colSpan={8}
                    className="text-muted-foreground p-8 text-center"
                  >
                    Loading…
                  </td>
                </tr>
              ) : !orders.length ? (
                <tr>
                  <td
                    colSpan={8}
                    className="text-muted-foreground p-10 text-center"
                  >
                    <FlaskConical className="mx-auto mb-2 size-8 opacity-40" />{" "}
                    No lab orders here
                  </td>
                </tr>
              ) : (
                orders.map((o) => (
                  <tr
                    key={o.id}
                    className="hover:bg-muted/40 cursor-pointer [&>td]:px-4 [&>td]:py-2.5"
                    onClick={() => setOpenId(o.id)}
                  >
                    <td className="font-mono text-xs">{o.number}</td>
                    <td>
                      <p className="font-medium capitalize">{o.patient_name}</p>
                      <p className="text-muted-foreground font-mono text-xs">
                        {o.patient_phone}
                      </p>
                    </td>
                    <td>
                      <p>{o.work_type}</p>
                      <p className="text-muted-foreground text-xs">
                        {[
                          o.teeth && `Teeth ${o.teeth}`,
                          o.shade && `Shade ${o.shade}`,
                          o.material,
                        ]
                          .filter(Boolean)
                          .join(" · ")}
                      </p>
                    </td>
                    <td className="whitespace-nowrap">{o.lab_name}</td>
                    <td className="text-xs whitespace-nowrap">
                      {o.sent_date ? formatDay(o.sent_date) : "—"}
                    </td>
                    <td
                      className={cn(
                        "text-xs whitespace-nowrap",
                        o.overdue && "font-semibold text-red-600",
                      )}
                    >
                      {o.due_date ? formatDay(o.due_date) : "—"}
                    </td>
                    <td className="text-right whitespace-nowrap tabular-nums">
                      {o.lab_cost != null ? money(o.lab_cost) : "—"}
                      {o.paid_at && (
                        <span className="ml-1 text-xs text-emerald-600">
                          paid
                        </span>
                      )}
                    </td>
                    <td>
                      <StatusBadge status={o.status} overdue={o.overdue} />
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      <NewOrderDialog
        open={creating}
        onOpenChange={setCreating}
        clinic={clinic}
        onCreated={setOpenId}
      />
      <OrderDialog id={openId} onClose={() => setOpenId(null)} />
    </div>
  );
}

function NewOrderDialog({ open, onOpenChange, clinic, onCreated }) {
  const { data: labs = [] } = useLabs();
  const { data: workTypes = [] } = useWorkTypes();
  const [search, setSearch] = useState("");
  const q = useDebounced(search);
  const [patient, setPatient] = useState(null);
  const [v, setV] = useState({});
  const create = useCreateLabOrder({
    onSuccess: (res) => {
      onOpenChange(false);
      onCreated?.(res.data.id);
    },
  });
  useEffect(() => {
    if (!open) return;
    setSearch("");
    setPatient(null);
    setV({
      lab_id: null,
      treatment_id: null,
      work_type: "Crown",
      teeth: "",
      shade: "",
      material: "",
      instructions: "",
      due_date: "",
      lab_cost: "",
      send_now: true,
    });
  }, [open]);
  const { data: patients = [] } = useQuery({
    queryKey: ["lab-patients", clinic?.id, q],
    queryFn: () =>
      searchClinicPatients(clinic.id, q).then((r) => r.data?.users ?? []),
    enabled: open && !!clinic && !patient,
  });
  const { data: treatments = [] } = useQuery({
    queryKey: ["lab-treatments", patient?.patient_id, clinic?.id],
    queryFn: () =>
      getPatientTreatments(patient.patient_id, clinic.id).then(
        (r) => r.data?.treatments ?? [],
      ),
    enabled: open && !!patient && !!clinic,
  });
  const set = (patch) => setV((cur) => ({ ...cur, ...patch }));
  const valid = patient && v.lab_id && v.work_type;
  const submit = () =>
    create.mutate({
      clinic_id: clinic.id,
      lab_id: v.lab_id,
      patient_id: patient.patient_id,
      treatment_id: v.treatment_id ?? null,
      work_type: v.work_type,
      teeth: v.teeth || null,
      shade: v.shade || null,
      material: v.material || null,
      instructions: v.instructions || null,
      due_date: v.due_date || null,
      lab_cost: v.lab_cost === "" ? null : Math.round(Number(v.lab_cost)),
      send_now: v.send_now,
    });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[92vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>New lab order</DialogTitle>
          <DialogDescription>
            Everything the lab needs to make the work.
          </DialogDescription>
        </DialogHeader>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5 sm:col-span-2">
            <Label htmlFor="lo-patient">Patient</Label>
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
                  onClick={() => setPatient(null)}
                  aria-label="Change patient"
                >
                  <X className="size-4" />
                </button>
              </div>
            ) : (
              <>
                <Input
                  id="lo-patient"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search name or phone"
                  autoComplete="off"
                />
                <ul className="max-h-36 overflow-y-auto rounded-lg border">
                  {patients.map((p) => (
                    <li key={p.patient_id}>
                      <button
                        type="button"
                        onClick={() => setPatient(p)}
                        className="hover:bg-muted flex w-full justify-between px-3 py-1.5 text-left text-sm"
                      >
                        <span className="capitalize">{p.fullname}</span>
                        <span className="text-muted-foreground font-mono text-xs">
                          {p.mobile_number}
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
              </>
            )}
          </div>
          <div className="space-y-1.5">
            <Label>Lab</Label>
            <SimpleSelect
              value={v.lab_id}
              onChange={(id) => set({ lab_id: id })}
              emptyLabel={
                labs.length ? "Choose a lab" : "Add a lab first (Labs tab)"
              }
              options={labs.map((l) => ({ value: l.id, label: l.name }))}
            />
          </div>
          <div className="space-y-1.5">
            <Label>Treatment (optional)</Label>
            <SimpleSelect
              value={v.treatment_id}
              onChange={(id) => set({ treatment_id: id })}
              emptyLabel="Not linked"
              options={treatments.map((t) => ({
                value: t.id,
                label: `${t.service_name} · ${new Date(t.created_at).toLocaleDateString("en-IN")}`,
              }))}
            />
          </div>
          <div className="space-y-1.5">
            <Label>Work</Label>
            <SimpleSelect
              value={v.work_type}
              onChange={(w) => set({ work_type: w ?? "Crown" })}
              options={workTypes.map((w) => ({ value: w, label: w }))}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="lo-teeth">Teeth</Label>
            <Input
              id="lo-teeth"
              value={v.teeth ?? ""}
              onChange={(e) => set({ teeth: e.target.value })}
              placeholder="e.g. 36, 37"
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="lo-shade">Shade</Label>
            <Input
              id="lo-shade"
              value={v.shade ?? ""}
              onChange={(e) => set({ shade: e.target.value })}
              placeholder="e.g. A2"
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="lo-material">Material</Label>
            <Input
              id="lo-material"
              value={v.material ?? ""}
              onChange={(e) => set({ material: e.target.value })}
              placeholder="e.g. Zirconia, PFM, E.max"
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="lo-due">Due back</Label>
            <DatePicker
              id="lo-due"
              min={todayIso()}
              value={v.due_date ?? ""}
              onChange={(due_date) => set({ due_date })}
              clearable
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="lo-cost">Lab charge (₹)</Label>
            <Input
              id="lo-cost"
              type="number"
              min={0}
              value={v.lab_cost ?? ""}
              onChange={(e) => set({ lab_cost: e.target.value })}
            />
          </div>
          <div className="space-y-1.5 sm:col-span-2">
            <Label htmlFor="lo-instr">Instructions for the lab</Label>
            <Textarea
              id="lo-instr"
              rows={3}
              value={v.instructions ?? ""}
              onChange={(e) => set({ instructions: e.target.value })}
            />
          </div>
          <label className="flex items-center gap-2 text-sm sm:col-span-2">
            <Checkbox
              checked={!!v.send_now}
              onCheckedChange={(c) => set({ send_now: !!c })}
            />{" "}
            Already sent to the lab today
          </label>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button disabled={!valid || create.isLoading} onClick={submit}>
            {create.isLoading && <Loader2 className="size-4 animate-spin" />}{" "}
            Create order
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function OrderDialog({ id, onClose }) {
  const { can } = useMyAccess();
  const { data: o } = useLabOrder(id);
  const change = useChangeLabStatus();
  const pay = useMarkLabPaid();
  const [pending, setPending] = useState(null); // status needing a note
  const [note, setNote] = useState("");
  const [dueDate, setDueDate] = useState("");
  const [payOpen, setPayOpen] = useState(false);
  const [toExpense, setToExpense] = useState(true);
  const [method, setMethod] = useState("bank_transfer");
  useEffect(() => {
    setPending(null);
    setNote("");
    setDueDate("");
    setPayOpen(false);
  }, [id]);
  const canManage = can("lab.manage");

  const act = (status) => {
    if (status === "remake" || status === "cancelled")
      return setPending(status);
    change.mutate({ id, status });
  };

  return (
    <Dialog open={!!id} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-h-[92vh] overflow-y-auto sm:max-w-2xl">
        {!o ? (
          <p className="text-muted-foreground p-6 text-sm">Loading…</p>
        ) : (
          <>
            <DialogHeader>
              <DialogTitle className="flex flex-wrap items-center gap-2">
                <span className="font-mono">{o.number}</span> · {o.work_type}
                <StatusBadge status={o.status} overdue={o.overdue} />
              </DialogTitle>
              <DialogDescription>
                <Link
                  href={`/patients/${o.patient_id}`}
                  className="capitalize underline-offset-4 hover:underline"
                >
                  {o.patient_name}
                </Link>{" "}
                · {o.lab_name}
                {o.lab_phone && ` (${o.lab_phone})`}
              </DialogDescription>
            </DialogHeader>

            <dl className="grid grid-cols-2 gap-x-6 gap-y-2 text-sm sm:grid-cols-3">
              {[
                ["Teeth", o.teeth],
                ["Shade", o.shade],
                ["Material", o.material],
                ["Sent", o.sent_date && formatDay(o.sent_date)],
                ["Due back", o.due_date && formatDay(o.due_date)],
                ["Received", o.received_date && formatDay(o.received_date)],
                ["Fitted", o.fitted_date && formatDay(o.fitted_date)],
                ["Lab charge", o.lab_cost != null ? money(o.lab_cost) : null],
                [
                  "Lab bill",
                  o.paid_at
                    ? `Paid ${formatDay(o.paid_at)}`
                    : o.lab_cost
                      ? "Unpaid"
                      : null,
                ],
              ].map(([label, value]) => (
                <div key={label}>
                  <dt className="text-muted-foreground text-xs">{label}</dt>
                  <dd
                    className={cn(
                      label === "Due back" &&
                        o.overdue &&
                        "font-semibold text-red-600",
                    )}
                  >
                    {value || "—"}
                  </dd>
                </div>
              ))}
            </dl>
            {o.instructions && (
              <p className="bg-muted/50 rounded-lg p-3 text-sm whitespace-pre-wrap">
                {o.instructions}
              </p>
            )}

            {canManage &&
              (o.next_statuses.length > 0 ||
                (!o.paid_at &&
                  o.lab_cost &&
                  ["received", "fitted"].includes(o.status))) && (
                <div className="flex flex-wrap gap-2 border-t pt-3">
                  {o.next_statuses.map((s) => {
                    const A = ACTION[s];
                    return (
                      <Button
                        key={s}
                        size="sm"
                        variant={
                          s === "cancelled" || s === "remake"
                            ? "outline"
                            : "default"
                        }
                        disabled={change.isLoading}
                        onClick={() => act(s)}
                      >
                        <A.icon className="size-3.5" /> {A.label}
                      </Button>
                    );
                  })}
                  {!o.paid_at &&
                    o.lab_cost > 0 &&
                    ["received", "fitted"].includes(o.status) && (
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => setPayOpen(true)}
                      >
                        <IndianRupee className="size-3.5" /> Pay lab bill
                      </Button>
                    )}
                </div>
              )}

            {pending && (
              <div className="bg-muted/40 space-y-2 rounded-xl border p-3">
                <Label htmlFor="lo-note">
                  {pending === "remake"
                    ? "What needs to be redone?"
                    : "Why is it cancelled? (optional)"}
                </Label>
                <Textarea
                  id="lo-note"
                  rows={2}
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  autoFocus
                />
                {pending === "remake" && (
                  <div className="flex items-center gap-2 text-sm">
                    <Label htmlFor="lo-newdue" className="font-normal">
                      New due date
                    </Label>
                    <DatePicker
                      id="lo-newdue"
                      className="h-8 w-44"
                      min={todayIso()}
                      value={dueDate}
                      onChange={setDueDate}
                    />
                  </div>
                )}
                <div className="flex justify-end gap-2">
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => setPending(null)}
                  >
                    Back
                  </Button>
                  <Button
                    size="sm"
                    disabled={
                      (pending === "remake" && !note.trim()) || change.isLoading
                    }
                    onClick={() =>
                      change.mutate(
                        {
                          id,
                          status: pending,
                          note: note || null,
                          due_date: dueDate || undefined,
                        },
                        { onSuccess: () => setPending(null) },
                      )
                    }
                  >
                    Confirm
                  </Button>
                </div>
              </div>
            )}

            {payOpen && (
              <div className="bg-muted/40 space-y-2 rounded-xl border p-3 text-sm">
                <p>
                  Mark{" "}
                  <span className="font-semibold">{money(o.lab_cost)}</span>{" "}
                  paid to {o.lab_name}?
                </p>
                {can("accounts.manage") && (
                  <div className="flex flex-wrap items-center gap-3">
                    <label className="flex items-center gap-2">
                      <Checkbox
                        checked={toExpense}
                        onCheckedChange={(c) => setToExpense(!!c)}
                      />{" "}
                      Add to expenses (Lab charges)
                    </label>
                    {toExpense && (
                      <SimpleSelect
                        className="h-8 w-40"
                        value={method}
                        onChange={(m) => setMethod(m ?? "bank_transfer")}
                        options={PAYMENT_METHODS}
                      />
                    )}
                  </div>
                )}
                <div className="flex justify-end gap-2">
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => setPayOpen(false)}
                  >
                    Back
                  </Button>
                  <Button
                    size="sm"
                    disabled={pay.isLoading}
                    onClick={() =>
                      pay.mutate(
                        {
                          id,
                          create_expense: can("accounts.manage") && toExpense,
                          payment_method: method,
                        },
                        { onSuccess: () => setPayOpen(false) },
                      )
                    }
                  >
                    Mark paid
                  </Button>
                </div>
              </div>
            )}

            <section>
              <h4 className="mb-2 text-sm font-semibold">History</h4>
              <ol className="space-y-2 border-l pl-4 text-sm">
                {o.events.map((e) => (
                  <li key={e.id} className="relative">
                    <span className="bg-primary absolute top-1.5 -left-[21px] size-2 rounded-full" />
                    <span className="font-medium">
                      {STATUS[e.status].label}
                    </span>
                    <span className="text-muted-foreground text-xs">
                      {" "}
                      ·{" "}
                      {new Date(e.created_at).toLocaleString("en-IN", {
                        dateStyle: "medium",
                        timeStyle: "short",
                      })}
                      {e.created_by_name ? ` · ${e.created_by_name}` : ""}
                    </span>
                    {e.note && (
                      <p className="text-muted-foreground">{e.note}</p>
                    )}
                  </li>
                ))}
              </ol>
            </section>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}

function Labs() {
  const { can } = useMyAccess();
  const { data: labs = [] } = useLabs({ include_archived: "true" });
  const update = useUpdateLab();
  const [editing, setEditing] = useState(null);
  return (
    <div className="space-y-3">
      {can("lab.manage") && (
        <div className="flex justify-end">
          <Button onClick={() => setEditing({})}>
            <Plus className="size-4" /> Add lab
          </Button>
        </div>
      )}
      <div className="bg-card overflow-hidden rounded-2xl border shadow-xs">
        <table className="w-full text-sm">
          <thead className="bg-muted/40 text-muted-foreground text-xs">
            <tr className="[&>th]:px-4 [&>th]:py-2.5 [&>th]:text-left [&>th]:font-medium">
              <th>Lab</th>
              <th>Contact</th>
              <th>Phone</th>
              <th className="!text-right">At the lab</th>
              <th className="!text-right">Unpaid</th>
              <th />
            </tr>
          </thead>
          <tbody className="divide-y">
            {!labs.length ? (
              <tr>
                <td
                  colSpan={6}
                  className="text-muted-foreground p-10 text-center"
                >
                  <FlaskConical className="mx-auto mb-2 size-8 opacity-40" /> No
                  labs yet — add the labs you work with.
                </td>
              </tr>
            ) : (
              labs.map((l) => (
                <tr
                  key={l.id}
                  className={cn(
                    "[&>td]:px-4 [&>td]:py-2.5",
                    l.archived_at && "opacity-50",
                  )}
                >
                  <td>
                    <p className="font-medium">{l.name}</p>
                    {l.address && (
                      <p className="text-muted-foreground max-w-64 truncate text-xs">
                        {l.address}
                      </p>
                    )}
                  </td>
                  <td>{l.contact_person ?? "—"}</td>
                  <td className="font-mono text-xs">{l.phone ?? "—"}</td>
                  <td className="text-right tabular-nums">{l.open_orders}</td>
                  <td
                    className={cn(
                      "text-right tabular-nums",
                      l.unpaid_amount > 0 && "text-amber-600",
                    )}
                  >
                    {money(l.unpaid_amount)}
                  </td>
                  <td className="text-right">
                    {can("lab.manage") && (
                      <>
                        <Button
                          variant="ghost"
                          size="sm"
                          className="h-7 text-xs"
                          onClick={() => setEditing(l)}
                        >
                          Edit
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          className="h-7 text-xs"
                          onClick={() =>
                            update.mutate({
                              id: l.id,
                              archived: !l.archived_at,
                            })
                          }
                        >
                          {l.archived_at ? "Restore" : "Archive"}
                        </Button>
                      </>
                    )}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
      <ContactDialog
        title={editing?.id ? "Edit lab" : "Add lab"}
        value={editing}
        onClose={() => setEditing(null)}
        useCreate={useCreateLab}
        useUpdate={useUpdateLab}
        withAddress
      />
    </div>
  );
}
