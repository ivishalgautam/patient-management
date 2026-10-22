"use client";
import { useEffect, useState } from "react";
import {
  Loader2,
  MoreHorizontal,
  Pencil,
  Plus,
  Receipt,
  Search,
  Tags,
  Trash2,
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
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { SimpleSelect } from "@/features/leads/components/shared";
import {
  useCreateExpense,
  useCreateExpenseCategory,
  useCurrentClinic,
  useDeleteExpense,
  useExpenseCategories,
  useExpenses,
  useUpdateExpense,
  useUpdateExpenseCategory,
} from "@/hooks/use-accounts";
import { useMyAccess } from "@/hooks/use-leads-module";
import {
  PAYMENT_METHODS,
  formatDay,
  methodLabel,
  money,
  rangePreset,
  todayIso,
} from "../lib";
import RangeFilter from "./range-filter";
import { DatePicker } from "@/components/ui/date-picker";

function useDebounced(value, ms = 300) {
  const [v, setV] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setV(value), ms);
    return () => clearTimeout(t);
  }, [value, ms]);
  return v;
}

// Expenses for the clinic picked in the header.
export default function ExpensesPage() {
  const { clinic } = useCurrentClinic();
  const { can } = useMyAccess();
  const canManage = can("accounts.manage");
  const [range, setRange] = useState(() => rangePreset("this_month"));
  const [categoryId, setCategoryId] = useState(null);
  const [method, setMethod] = useState(null);
  const [search, setSearch] = useState("");
  const q = useDebounced(search);
  const [page, setPage] = useState(1);
  const [editing, setEditing] = useState(null); // null | {} (new) | expense
  const [categoriesOpen, setCategoriesOpen] = useState(false);
  const { data: categories = [] } = useExpenseCategories();
  const params = {
    clinic_id: clinic?.id,
    ...range,
    category_id: categoryId,
    payment_method: method,
    q: q || undefined,
    page,
    limit: 25,
  };
  const { data: res, isLoading } = useExpenses(params, { enabled: !!clinic });
  const remove = useDeleteExpense();
  const expenses = res?.data ?? [];
  const meta = res?.meta;
  const pages = meta ? Math.max(1, Math.ceil(meta.total / meta.limit)) : 1;
  useEffect(
    () => setPage(1),
    [clinic?.id, range.from, range.to, categoryId, method, q],
  );

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-3xl font-bold tracking-tight">Expenses</h2>
          <p className="text-muted-foreground text-sm">
            {clinic
              ? `Spending at ${clinic.name}`
              : "Pick a clinic in the header"}
          </p>
        </div>
        {canManage && (
          <div className="flex gap-2">
            <Button variant="outline" onClick={() => setCategoriesOpen(true)}>
              <Tags className="size-4" /> Categories
            </Button>
            <Button onClick={() => setEditing({})} disabled={!clinic}>
              <Plus className="size-4" /> Add expense
            </Button>
          </div>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <RangeFilter range={range} onChange={setRange} />
        <SimpleSelect
          className="w-48"
          value={categoryId}
          onChange={setCategoryId}
          emptyLabel="All categories"
          options={categories.map((c) => ({ value: c.id, label: c.name }))}
        />
        <SimpleSelect
          className="w-40"
          value={method}
          onChange={setMethod}
          emptyLabel="Any method"
          options={PAYMENT_METHODS}
        />
        <div className="relative min-w-48 flex-1">
          <Search className="text-muted-foreground absolute top-1/2 left-2.5 size-4 -translate-y-1/2" />
          <Input
            className="h-9 pl-8"
            placeholder="Search vendor, reference, notes"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
      </div>

      <div className="bg-card overflow-hidden rounded-2xl border shadow-xs">
        <div className="flex items-center justify-between border-b px-4 py-3">
          <span className="text-muted-foreground text-sm">
            {meta ? `${meta.total} expense${meta.total === 1 ? "" : "s"}` : "…"}
          </span>
          <span className="text-sm">
            Total{" "}
            <span className="font-semibold tabular-nums">
              {money(meta?.total_amount)}
            </span>
          </span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-muted/40 text-muted-foreground text-xs">
              <tr className="[&>th]:px-4 [&>th]:py-2.5 [&>th]:text-left [&>th]:font-medium [&>th]:whitespace-nowrap">
                <th>Date</th>
                <th>Category</th>
                <th>Vendor / notes</th>
                <th>Method</th>
                <th className="!text-right">Amount</th>
                <th>Added by</th>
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
              ) : !expenses.length ? (
                <tr>
                  <td
                    colSpan={7}
                    className="text-muted-foreground p-10 text-center"
                  >
                    <Receipt className="mx-auto mb-2 size-8 opacity-40" /> No
                    expenses in this period
                  </td>
                </tr>
              ) : (
                expenses.map((e) => (
                  <tr
                    key={e.id}
                    className="hover:bg-muted/40 [&>td]:px-4 [&>td]:py-2.5"
                  >
                    <td className="whitespace-nowrap">
                      {formatDay(e.expense_date)}
                    </td>
                    <td>
                      <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
                        <span
                          className="size-2.5 rounded-full"
                          style={{ background: e.category_color }}
                        />
                        {e.category_name}
                      </span>
                    </td>
                    <td className="max-w-72">
                      <p className="truncate">{e.vendor || "—"}</p>
                      {(e.reference || e.notes) && (
                        <p className="text-muted-foreground truncate text-xs">
                          {[e.reference, e.notes].filter(Boolean).join(" · ")}
                        </p>
                      )}
                    </td>
                    <td className="whitespace-nowrap">
                      {methodLabel(e.payment_method)}
                    </td>
                    <td className="text-right font-medium whitespace-nowrap tabular-nums">
                      {money(e.amount)}
                    </td>
                    <td className="text-muted-foreground text-xs whitespace-nowrap">
                      {e.created_by_name ?? "—"}
                    </td>
                    <td>
                      {canManage && (
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button
                              variant="ghost"
                              size="icon"
                              className="size-8"
                              aria-label="Expense actions"
                            >
                              <MoreHorizontal className="size-4" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            <DropdownMenuItem onClick={() => setEditing(e)}>
                              <Pencil className="size-4" /> Edit
                            </DropdownMenuItem>
                            <DropdownMenuItem
                              className="text-destructive"
                              onClick={() =>
                                window.confirm(
                                  `Delete this ${money(e.amount)} expense?`,
                                ) && remove.mutate(e.id)
                              }
                            >
                              <Trash2 className="size-4" /> Delete
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        {pages > 1 && (
          <div className="flex items-center justify-between border-t px-4 py-2 text-sm">
            <span className="text-muted-foreground">
              Page {page} of {pages}
            </span>
            <div className="flex gap-2">
              <Button
                variant="outline"
                size="sm"
                disabled={page <= 1}
                onClick={() => setPage(page - 1)}
              >
                Previous
              </Button>
              <Button
                variant="outline"
                size="sm"
                disabled={page >= pages}
                onClick={() => setPage(page + 1)}
              >
                Next
              </Button>
            </div>
          </div>
        )}
      </div>

      <ExpenseDialog
        expense={editing}
        clinicId={clinic?.id}
        categories={categories}
        onClose={() => setEditing(null)}
      />
      <CategoriesDialog
        open={categoriesOpen}
        onOpenChange={setCategoriesOpen}
      />
    </div>
  );
}

const blank = (clinicId) => ({
  clinic_id: clinicId,
  category_id: null,
  expense_date: todayIso(),
  amount: "",
  payment_method: "cash",
  vendor: "",
  reference: "",
  notes: "",
});

function ExpenseDialog({ expense, clinicId, categories, onClose }) {
  const open = !!expense;
  const isEdit = !!expense?.id;
  const [v, setV] = useState(blank(clinicId));
  const create = useCreateExpense({ onSuccess: onClose });
  const update = useUpdateExpense({ onSuccess: onClose });
  useEffect(() => {
    if (!expense) return;
    setV(
      expense.id
        ? {
            ...blank(clinicId),
            ...expense,
            expense_date: String(expense.expense_date).slice(0, 10),
          }
        : blank(clinicId),
    );
  }, [expense, clinicId]);
  const set = (patch) => setV((cur) => ({ ...cur, ...patch }));
  const busy = create.isLoading || update.isLoading;
  const valid = v.category_id && v.expense_date && Number(v.amount) > 0;
  const submit = (e) => {
    e.preventDefault();
    const body = {
      clinic_id: v.clinic_id,
      category_id: v.category_id,
      expense_date: v.expense_date,
      amount: Math.round(Number(v.amount)),
      payment_method: v.payment_method,
      vendor: v.vendor || null,
      reference: v.reference || null,
      notes: v.notes || null,
    };
    if (isEdit) update.mutate({ id: expense.id, ...body });
    else create.mutate(body);
  };
  const activeCategories = categories.filter(
    (c) => !c.archived_at || c.id === v.category_id,
  );

  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{isEdit ? "Edit expense" : "Add expense"}</DialogTitle>
          <DialogDescription>
            Expenses paid in cash also come out of the cash book.
          </DialogDescription>
        </DialogHeader>
        <form
          id="expense-form"
          onSubmit={submit}
          className="grid gap-4 sm:grid-cols-2"
        >
          <div className="space-y-1.5 sm:col-span-2">
            <Label>Category</Label>
            <SimpleSelect
              value={v.category_id}
              onChange={(id) => set({ category_id: id })}
              emptyLabel="Choose a category"
              options={activeCategories.map((c) => ({
                value: c.id,
                label: c.name,
              }))}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="exp-amount">Amount (₹)</Label>
            <Input
              id="exp-amount"
              type="number"
              min={1}
              step={1}
              inputMode="numeric"
              value={v.amount}
              onChange={(e) => set({ amount: e.target.value })}
              required
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="exp-date">Date</Label>
            <DatePicker
              id="exp-date"
              value={v.expense_date}
              max={todayIso()}
              onChange={(expense_date) => set({ expense_date })}
            />
          </div>
          <div className="space-y-1.5">
            <Label>Paid by</Label>
            <SimpleSelect
              value={v.payment_method}
              onChange={(m) => set({ payment_method: m ?? "cash" })}
              options={PAYMENT_METHODS}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="exp-ref">Bill / reference no.</Label>
            <Input
              id="exp-ref"
              value={v.reference ?? ""}
              onChange={(e) => set({ reference: e.target.value })}
            />
          </div>
          <div className="space-y-1.5 sm:col-span-2">
            <Label htmlFor="exp-vendor">Vendor / paid to</Label>
            <Input
              id="exp-vendor"
              value={v.vendor ?? ""}
              onChange={(e) => set({ vendor: e.target.value })}
              placeholder="e.g. Dental Depot"
            />
          </div>
          <div className="space-y-1.5 sm:col-span-2">
            <Label htmlFor="exp-notes">Notes</Label>
            <Textarea
              id="exp-notes"
              rows={2}
              value={v.notes ?? ""}
              onChange={(e) => set({ notes: e.target.value })}
            />
          </div>
        </form>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" form="expense-form" disabled={!valid || busy}>
            {busy && <Loader2 className="size-4 animate-spin" />}{" "}
            {isEdit ? "Save" : "Add expense"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function CategoriesDialog({ open, onOpenChange }) {
  const { data: categories = [] } = useExpenseCategories({
    include_archived: "true",
  });
  const create = useCreateExpenseCategory({ onSuccess: () => setName("") });
  const update = useUpdateExpenseCategory();
  const [name, setName] = useState("");
  const [color, setColor] = useState("#0ea5e9");
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Expense categories</DialogTitle>
          <DialogDescription>
            Archived categories keep their past expenses but can&apos;t be
            picked for new ones.
          </DialogDescription>
        </DialogHeader>
        <ul className="max-h-80 space-y-1 overflow-y-auto">
          {categories.map((c) => (
            <li
              key={c.id}
              className="hover:bg-muted/50 flex items-center gap-2 rounded-lg px-2 py-1.5 text-sm"
            >
              <input
                type="color"
                value={c.color}
                onChange={(e) =>
                  update.mutate({ id: c.id, color: e.target.value })
                }
                className="size-6 cursor-pointer rounded border"
                aria-label={`Colour for ${c.name}`}
              />
              <span
                className={
                  c.archived_at ? "text-muted-foreground line-through" : ""
                }
              >
                {c.name}
              </span>
              <span className="text-muted-foreground text-xs">
                {c.expense_count}
              </span>
              <Button
                variant="ghost"
                size="sm"
                className="ml-auto h-7 text-xs"
                onClick={() =>
                  update.mutate({ id: c.id, archived: !c.archived_at })
                }
              >
                {c.archived_at ? "Restore" : "Archive"}
              </Button>
            </li>
          ))}
        </ul>
        <form
          className="flex gap-2 border-t pt-3"
          onSubmit={(e) => {
            e.preventDefault();
            if (name.trim()) create.mutate({ name: name.trim(), color });
          }}
        >
          <input
            type="color"
            value={color}
            onChange={(e) => setColor(e.target.value)}
            className="h-9 w-9 cursor-pointer rounded border"
            aria-label="New category colour"
          />
          <Input
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="New category"
            maxLength={120}
          />
          <Button type="submit" disabled={!name.trim() || create.isLoading}>
            Add
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
