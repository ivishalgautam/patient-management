"use client";
import { useEffect, useState } from "react";
import { ArrowDownLeft, ArrowUpRight, HandCoins, Landmark, Loader2, Plus, Receipt, Trash2, Wallet } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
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
// How each kind of movement looks in the list. Patient payments and expenses
// come from elsewhere in the app; the rest are cash entries made here.
const KIND = {
  opening_balance: { label: "Opening balance", Icon: Wallet },
  cash_in: { label: "Cash in", Icon: ArrowDownLeft },
  cash_out: { label: "Cash out", Icon: ArrowUpRight },
  bank_deposit: { label: "Bank deposit", Icon: Landmark },
  patient_payment: { label: "Patient payment", Icon: HandCoins },
  expense: { label: "Expense", Icon: Receipt },
};

const signed = (n) => `${n < 0 ? "−" : "+"}${money(Math.abs(n))}`;

// Newest-first entries split into days, each with its net movement.
function byDay(entries) {
  const days = [];
  for (const e of entries) {
    const key = String(e.date).slice(0, 10);
    let day = days[days.length - 1];
    if (!day || day.key !== key) days.push((day = { key, net: 0, entries: [] }));
    day.entries.push(e);
    day.net += Number(e.amount);
  }
  return days;
}

// Petty cash / cash in hand at the clinic picked in the header.
export default function CashBookPage() {
  const { clinic } = useCurrentClinic();
  const { can } = useMyAccess();
  const canManage = can("accounts.manage");
  const [range, setRange] = useState(() => rangePreset("this_month"));
  const [adding, setAdding] = useState(null);
  const { data: book, isLoading } = useCashBook({ clinic_id: clinic?.id, ...range }, { enabled: !!clinic });
  const remove = useDeleteCashEntry();
  const t = book?.totals;

  // Opening + every movement = cash in hand. Other in/out only show when used.
  const flow = t
    ? [
        { label: "Opening balance", value: book.opening_balance, sign: "" },
        { label: "Received from patients", value: t.cash_received, sign: "+" },
        t.cash_in ? { label: "Other cash in", value: t.cash_in, sign: "+" } : null,
        { label: "Cash expenses", value: t.expenses, sign: "−" },
        t.cash_out ? { label: "Cash out", value: t.cash_out, sign: "−" } : null,
        { label: "Bank deposits", value: t.bank_deposits, sign: "−" },
      ].filter(Boolean)
    : [];
  const days = book ? byDay(book.entries) : [];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Cash book</h1>
          <p className="text-muted-foreground text-sm">
            {clinic ? `Cash in the drawer at ${clinic.name}.` : "Pick a clinic in the header."}
            {book?.started_on && <> Started on {formatDay(book.started_on)}.</>}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <RangeFilter range={range} onChange={setRange} />
          {canManage && (
            <>
              <Button variant="outline" className="rounded-full" onClick={() => setAdding("bank_deposit")} disabled={!clinic}>
                <Landmark /> Bank deposit
              </Button>
              <Button className="rounded-full" onClick={() => setAdding("cash_in")} disabled={!clinic}>
                <Plus /> Cash entry
              </Button>
            </>
          )}
        </div>
      </div>

      {book && !book.started_on && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-500/30 bg-amber-500/10 px-5 py-4 text-sm text-amber-900 dark:text-amber-100">
          <span className="max-w-2xl">
            <strong className="font-semibold">Start the cash book.</strong> Count the cash in the drawer and enter it as the opening balance. Until then, earlier cash isn&apos;t carried forward.
          </span>
          {canManage && (
            <Button size="sm" variant="outline" className="rounded-full" onClick={() => setAdding("opening_balance")}>
              <Wallet /> Set opening balance
            </Button>
          )}
        </div>
      )}

      {isLoading || !book ? (
        <Skeleton className="h-40 rounded-3xl" />
      ) : (
        <section className="bg-card grid gap-6 rounded-3xl border p-5 shadow-xs sm:p-6 lg:grid-cols-[minmax(220px,1fr)_3fr] lg:items-center">
          <div>
            <p className="text-muted-foreground text-sm">Cash in hand</p>
            <p className="mt-1 text-5xl font-semibold tracking-tight">{money(book.closing_balance)}</p>
            <p className="text-muted-foreground mt-1 text-xs">{range.to >= todayIso() ? "as of today" : `at the end of ${formatDay(range.to)}`}</p>
          </div>
          <dl className="grid grid-cols-2 gap-2 sm:grid-cols-3 xl:grid-cols-6">
            {flow.map((f) => (
              <div key={f.label} className="bg-muted/40 rounded-2xl border px-3.5 py-3">
                <dt className="text-muted-foreground text-xs">{f.label}</dt>
                <dd className="mt-1 text-lg font-semibold">
                  {f.sign && <span className="text-muted-foreground mr-0.5 font-normal">{f.sign}</span>}
                  {money(f.value)}
                </dd>
              </div>
            ))}
          </dl>
        </section>
      )}

      <section className="bg-card overflow-hidden rounded-3xl border shadow-xs">
        <div className="flex items-center justify-between gap-2 border-b px-5 py-3.5">
          <h2 className="font-semibold">Movements</h2>
          <span className="text-muted-foreground text-xs">Newest first · patient cash payments and cash expenses appear automatically</span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="text-muted-foreground text-xs">
              <tr className="[&>th]:px-5 [&>th]:py-2 [&>th]:text-left [&>th]:font-medium [&>th]:whitespace-nowrap">
                <th>Type</th>
                <th>Details</th>
                <th className="!text-right">Amount</th>
                <th className="!text-right">Balance</th>
                <th className="w-12" />
              </tr>
            </thead>
            {isLoading ? (
              <tbody>
                <tr>
                  <td colSpan={5} className="text-muted-foreground p-8 text-center">
                    Loading…
                  </td>
                </tr>
              </tbody>
            ) : !days.length ? (
              <tbody>
                <tr>
                  <td colSpan={5} className="text-muted-foreground p-12 text-center">
                    <Wallet className="mx-auto mb-2 size-8 opacity-40" />
                    No cash moved in this period
                  </td>
                </tr>
              </tbody>
            ) : (
              days.map((day) => (
                <tbody key={day.key} className="border-t">
                  <tr className="bg-muted/40">
                    <th colSpan={3} scope="rowgroup" className="px-5 py-2 text-left text-xs font-semibold">
                      {formatDay(day.key)}
                    </th>
                    <td colSpan={2} className="text-muted-foreground px-5 py-2 text-right text-xs tabular-nums">
                      Net {signed(day.net)}
                    </td>
                  </tr>
                  {day.entries.map((e) => {
                    const kind = KIND[e.kind] ?? { label: e.kind, Icon: Wallet };
                    const isIn = e.amount > 0;
                    return (
                      <tr key={`${e.kind}-${e.id}`} className="hover:bg-muted/30 border-t [&>td]:px-5 [&>td]:py-2.5">
                        <td className="whitespace-nowrap">
                          <span className="inline-flex items-center gap-2">
                            <span
                              className={cn(
                                "flex size-7 items-center justify-center rounded-lg",
                                isIn ? "bg-primary-subtle text-primary" : "bg-muted text-muted-foreground",
                              )}
                            >
                              <kind.Icon className="size-3.5" aria-hidden />
                            </span>
                            {kind.label}
                          </span>
                        </td>
                        <td className="max-w-96">
                          <p className="truncate">{e.description || (e.bank_name ? `Deposited in ${e.bank_name}` : "—")}</p>
                          {(e.reference || (e.bank_name && e.description)) && (
                            <p className="text-muted-foreground truncate text-xs">{[e.bank_name, e.reference].filter(Boolean).join(" · ")}</p>
                          )}
                        </td>
                        <td className={cn("text-right font-medium whitespace-nowrap tabular-nums", isIn && "text-primary")}>{signed(e.amount)}</td>
                        <td className="text-muted-foreground text-right whitespace-nowrap tabular-nums">{money(e.balance)}</td>
                        <td>
                          {e.editable && canManage && (
                            <Button
                              variant="ghost"
                              size="icon"
                              className="size-8"
                              aria-label="Delete entry"
                              onClick={() => window.confirm("Delete this cash entry?") && remove.mutate(e.id)}
                            >
                              <Trash2 className="size-4" />
                            </Button>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              ))
            )}
          </table>
        </div>
      </section>

      <CashEntryDialog type={adding} clinicId={clinic?.id} onClose={() => setAdding(null)} />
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
