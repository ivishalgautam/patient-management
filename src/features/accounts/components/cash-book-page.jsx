"use client";
import { useEffect, useState } from "react";
import {
  ArrowDownLeft,
  ArrowUpRight,
  Landmark,
  Loader2,
  Plus,
  Trash2,
  Wallet,
} from "lucide-react";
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
  useCashBook,
  useCreateCashEntry,
  useCurrentClinic,
  useDeleteCashEntry,
} from "@/hooks/use-accounts";
import { useMyAccess } from "@/hooks/use-leads-module";
import { cn } from "@/lib/utils";
import { formatDay, money, rangePreset, todayIso } from "../lib";
import RangeFilter from "./range-filter";
import { DatePicker } from "@/components/ui/date-picker";

const ENTRY_TYPES = [
  {
    value: "cash_in",
    label: "Cash in",
    hint: "Cash added to the drawer (e.g. from the bank)",
    Icon: ArrowDownLeft,
  },
  {
    value: "cash_out",
    label: "Cash out",
    hint: "Cash taken out that isn't an expense",
    Icon: ArrowUpRight,
  },
  {
    value: "bank_deposit",
    label: "Bank deposit",
    hint: "Cash deposited in the clinic's bank account",
    Icon: Landmark,
  },
  {
    value: "opening_balance",
    label: "Opening balance",
    hint: "Cash in hand when you start using the cash book",
    Icon: Wallet,
  },
];
const KIND_LABEL = {
  opening_balance: "Opening balance",
  cash_in: "Cash in",
  cash_out: "Cash out",
  bank_deposit: "Bank deposit",
  patient_payment: "Patient payment",
  expense: "Expense",
};

// Petty cash / cash in hand at the clinic picked in the header.
export default function CashBookPage() {
  const { clinic } = useCurrentClinic();
  const { can } = useMyAccess();
  const [range, setRange] = useState(() => rangePreset("this_month"));
  const [adding, setAdding] = useState(null);
  const { data: book, isLoading } = useCashBook(
    { clinic_id: clinic?.id, ...range },
    { enabled: !!clinic },
  );
  const remove = useDeleteCashEntry();
  const t = book?.totals;
  const cards = [
    { label: "Opening balance", value: book?.opening_balance },
    {
      label: "Cash received from patients",
      value: t?.cash_received,
      tone: "text-emerald-600",
    },
    {
      label: "Cash expenses",
      value: t?.expenses,
      tone: "text-red-600",
      minus: true,
    },
    { label: "Bank deposits", value: t?.bank_deposits, minus: true },
    { label: "Cash in hand", value: book?.closing_balance, strong: true },
  ];

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-3xl font-bold tracking-tight">Cash book</h2>
          <p className="text-muted-foreground text-sm">
            {clinic
              ? `Cash in hand at ${clinic.name}`
              : "Pick a clinic in the header"}
          </p>
        </div>
        {can("accounts.manage") && (
          <div className="flex flex-wrap gap-2">
            <Button
              variant="outline"
              onClick={() => setAdding("bank_deposit")}
              disabled={!clinic}
            >
              <Landmark className="size-4" /> Bank deposit
            </Button>
            <Button onClick={() => setAdding("cash_in")} disabled={!clinic}>
              <Plus className="size-4" /> Cash entry
            </Button>
          </div>
        )}
      </div>

      {book && !book.started_on && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-sm text-amber-800 dark:text-amber-200">
          <span>
            Count the cash in the drawer and enter it as the opening balance to
            start the cash book. Until then, earlier cash isn&apos;t carried
            forward.
          </span>
          {can("accounts.manage") && (
            <Button
              size="sm"
              variant="outline"
              onClick={() => setAdding("opening_balance")}
            >
              <Wallet className="size-4" /> Set opening balance
            </Button>
          )}
        </div>
      )}
      {book?.started_on && (
        <p className="text-muted-foreground text-xs">
          Cash book started on {formatDay(book.started_on)}.
        </p>
      )}

      <RangeFilter range={range} onChange={setRange} />

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
        {cards.map((c) => (
          <div
            key={c.label}
            className={cn(
              "bg-card rounded-2xl border p-4 shadow-xs",
              c.strong && "border-primary/40 bg-primary/5",
            )}
          >
            <p className="text-muted-foreground text-xs">{c.label}</p>
            <p
              className={cn(
                "mt-1 text-xl font-semibold tabular-nums",
                c.tone,
                c.strong && "text-2xl",
              )}
            >
              {c.value == null
                ? "—"
                : `${c.minus && c.value ? "− " : ""}${money(c.value)}`}
            </p>
          </div>
        ))}
      </div>

      <div className="bg-card overflow-hidden rounded-2xl border shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-muted/40 text-muted-foreground text-xs">
              <tr className="[&>th]:px-4 [&>th]:py-2.5 [&>th]:text-left [&>th]:font-medium [&>th]:whitespace-nowrap">
                <th>Date</th>
                <th>Type</th>
                <th>Details</th>
                <th className="!text-right">In</th>
                <th className="!text-right">Out</th>
                <th className="!text-right">Balance</th>
                <th className="w-10" />
              </tr>
            </thead>
            <tbody className="divide-y">
              {isLoading ? (
                <tr>
                  <td
                    colSpan={7}
                    className="text-muted-foreground p-8 text-center"
                  >
                    Loading…
                  </td>
                </tr>
              ) : !book?.entries.length ? (
                <tr>
                  <td
                    colSpan={7}
                    className="text-muted-foreground p-10 text-center"
                  >
                    <Wallet className="mx-auto mb-2 size-8 opacity-40" /> No
                    cash movements in this period
                  </td>
                </tr>
              ) : (
                book.entries.map((e) => (
                  <tr
                    key={`${e.kind}-${e.id}`}
                    className="hover:bg-muted/40 [&>td]:px-4 [&>td]:py-2.5"
                  >
                    <td className="whitespace-nowrap">{formatDay(e.date)}</td>
                    <td className="whitespace-nowrap">
                      {KIND_LABEL[e.kind] ?? e.kind}
                    </td>
                    <td className="max-w-80">
                      <p className="truncate">
                        {e.description ||
                          (e.bank_name ? `Deposited in ${e.bank_name}` : "—")}
                      </p>
                      {(e.reference || (e.bank_name && e.description)) && (
                        <p className="text-muted-foreground truncate text-xs">
                          {[e.bank_name, e.reference]
                            .filter(Boolean)
                            .join(" · ")}
                        </p>
                      )}
                    </td>
                    <td className="text-right text-emerald-600 tabular-nums">
                      {e.amount > 0 ? money(e.amount) : ""}
                    </td>
                    <td className="text-right text-red-600 tabular-nums">
                      {e.amount < 0 ? money(-e.amount) : ""}
                    </td>
                    <td className="text-right font-medium tabular-nums">
                      {money(e.balance)}
                    </td>
                    <td>
                      {e.editable && can("accounts.manage") && (
                        <Button
                          variant="ghost"
                          size="icon"
                          className="size-8"
                          aria-label="Delete entry"
                          onClick={() =>
                            window.confirm("Delete this cash entry?") &&
                            remove.mutate(e.id)
                          }
                        >
                          <Trash2 className="size-4" />
                        </Button>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
      <p className="text-muted-foreground text-xs">
        Cash payments from patients and expenses paid in cash appear here
        automatically. Newest first.
      </p>

      <CashEntryDialog
        type={adding}
        clinicId={clinic?.id}
        onClose={() => setAdding(null)}
      />
    </div>
  );
}

function CashEntryDialog({ type, clinicId, onClose }) {
  const [v, setV] = useState({});
  const create = useCreateCashEntry({ onSuccess: onClose });
  useEffect(() => {
    if (type)
      setV({
        type,
        entry_date: todayIso(),
        amount: "",
        bank_name: "",
        reference: "",
        notes: "",
      });
  }, [type]);
  const set = (patch) => setV((cur) => ({ ...cur, ...patch }));
  const valid =
    Number(v.amount) > 0 &&
    v.entry_date &&
    (v.type !== "bank_deposit" || v.bank_name?.trim());
  const submit = (e) => {
    e.preventDefault();
    create.mutate({
      clinic_id: clinicId,
      type: v.type,
      entry_date: v.entry_date,
      amount: Math.round(Number(v.amount)),
      bank_name: v.bank_name || null,
      reference: v.reference || null,
      notes: v.notes || null,
    });
  };
  return (
    <Dialog open={!!type} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Cash entry</DialogTitle>
          <DialogDescription>
            Record cash moving in or out of the clinic&apos;s drawer.
          </DialogDescription>
        </DialogHeader>
        <form id="cash-form" onSubmit={submit} className="space-y-4">
          <div className="grid grid-cols-2 gap-2">
            {ENTRY_TYPES.map(({ value, label, hint, Icon }) => (
              <button
                key={value}
                type="button"
                onClick={() => set({ type: value })}
                className={cn(
                  "rounded-xl border p-3 text-left transition-colors",
                  v.type === value
                    ? "border-primary bg-primary/5"
                    : "hover:bg-muted/50",
                )}
              >
                <span className="flex items-center gap-2 text-sm font-medium">
                  <Icon className="size-4" /> {label}
                </span>
                <span className="text-muted-foreground mt-0.5 block text-xs">
                  {hint}
                </span>
              </button>
            ))}
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="cash-amount">Amount (₹)</Label>
              <Input
                id="cash-amount"
                type="number"
                min={1}
                step={1}
                value={v.amount ?? ""}
                onChange={(e) => set({ amount: e.target.value })}
                required
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="cash-date">Date</Label>
              <DatePicker
                id="cash-date"
                max={todayIso()}
                value={v.entry_date ?? ""}
                onChange={(entry_date) => set({ entry_date })}
              />
            </div>
            {v.type === "bank_deposit" && (
              <div className="space-y-1.5">
                <Label htmlFor="cash-bank">Bank</Label>
                <Input
                  id="cash-bank"
                  value={v.bank_name ?? ""}
                  onChange={(e) => set({ bank_name: e.target.value })}
                  placeholder="e.g. HDFC Bank"
                  required
                />
              </div>
            )}
            <div className="space-y-1.5">
              <Label htmlFor="cash-ref">
                {v.type === "bank_deposit" ? "Deposit slip no." : "Reference"}
              </Label>
              <Input
                id="cash-ref"
                value={v.reference ?? ""}
                onChange={(e) => set({ reference: e.target.value })}
              />
            </div>
            <div className="space-y-1.5 sm:col-span-2">
              <Label htmlFor="cash-notes">Notes</Label>
              <Textarea
                id="cash-notes"
                rows={2}
                value={v.notes ?? ""}
                onChange={(e) => set({ notes: e.target.value })}
              />
            </div>
          </div>
        </form>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button
            type="submit"
            form="cash-form"
            disabled={!valid || create.isLoading}
          >
            {create.isLoading && <Loader2 className="size-4 animate-spin" />}{" "}
            Save
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
