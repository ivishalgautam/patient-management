"use client";
import { useEffect, useState } from "react";
import {
  AlertTriangle,
  Boxes,
  History,
  Loader2,
  Minus,
  MoreHorizontal,
  Package,
  Pencil,
  Plus,
  Search,
  ShoppingCart,
  Trash2,
  Truck,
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
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { SimpleSelect } from "@/features/leads/components/shared";
import { useCurrentClinic } from "@/hooks/use-accounts";
import { useMyAccess } from "@/hooks/use-leads-module";
import {
  useCreateItem,
  useCreateSupplier,
  useInventoryCategories,
  useInventoryReport,
  useItems,
  useMovements,
  useRecordMovement,
  useSuppliers,
  useUpdateItem,
  useUpdateSupplier,
} from "@/hooks/use-inventory-lab";
import RangeFilter from "@/features/accounts/components/range-filter";
import {
  PAYMENT_METHODS,
  formatDay,
  money,
  rangePreset,
  todayIso,
} from "@/features/accounts/lib";
import { cn } from "@/lib/utils";
import { DatePicker } from "@/components/ui/date-picker";

const MOVE = {
  used: { label: "Record use", verb: "Used", icon: Minus },
  purchase: { label: "Record purchase", verb: "Purchased", icon: ShoppingCart },
  wasted: { label: "Record wastage", verb: "Wasted", icon: Trash2 },
  adjustment: { label: "Correct stock", verb: "Correction", icon: Pencil },
};

export default function InventoryPage() {
  const { clinic } = useCurrentClinic();
  const [tab, setTab] = useState("stock");
  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-3xl font-bold tracking-tight">Inventory</h2>
        <p className="text-muted-foreground text-sm">
          {clinic
            ? `Dental materials and consumables at ${clinic.name}`
            : "Pick a clinic in the header"}
        </p>
      </div>
      <div className="flex items-center gap-1 border-b">
        {[
          ["stock", "Stock"],
          ["report", "Usage & wastage"],
          ["suppliers", "Suppliers"],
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
      {clinic && tab === "stock" && <StockTab clinic={clinic} />}
      {clinic && tab === "report" && <ReportTab clinic={clinic} />}
      {tab === "suppliers" && <SuppliersTab />}
    </div>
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

function StockTab({ clinic }) {
  const { can } = useMyAccess();
  const canManage = can("inventory.manage");
  const [search, setSearch] = useState("");
  const q = useDebounced(search);
  const [category, setCategory] = useState(null);
  const [lowOnly, setLowOnly] = useState(false);
  const [editing, setEditing] = useState(null);
  const [moving, setMoving] = useState(null); // { item, type }
  const [history, setHistory] = useState(null);
  const { data: categories = [] } = useInventoryCategories();
  const { data: items = [], isLoading } = useItems({
    clinic_id: clinic.id,
    q: q || undefined,
    category,
    low_stock: lowOnly ? "true" : undefined,
  });
  const { data: report } = useInventoryReport({
    clinic_id: clinic.id,
    from: todayIso(),
    to: todayIso(),
  });
  const update = useUpdateItem();
  const t = report?.totals;

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <Stat label="Items" value={t?.items} />
        <Stat
          label="Low on stock"
          value={t?.low_stock}
          tone={t?.low_stock ? "text-amber-600" : ""}
          onClick={() => setLowOnly(true)}
        />
        <Stat label="Stock value" value={t ? money(t.stock_value) : null} />
        <Stat
          label="Expiring in 60 days"
          value={report?.expiring.length}
          tone={report?.expiring.length ? "text-red-600" : ""}
        />
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <div className="relative min-w-48 flex-1">
          <Search className="text-muted-foreground absolute top-1/2 left-2.5 size-4 -translate-y-1/2" />
          <Input
            className="h-9 pl-8"
            placeholder="Search name or SKU"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <SimpleSelect
          className="w-52"
          value={category}
          onChange={setCategory}
          emptyLabel="All categories"
          options={categories.map((c) => ({ value: c, label: c }))}
        />
        <label className="flex items-center gap-2 text-sm">
          <Checkbox
            checked={lowOnly}
            onCheckedChange={(v) => setLowOnly(!!v)}
          />{" "}
          Low stock only
        </label>
        {canManage && (
          <Button className="ml-auto" onClick={() => setEditing({})}>
            <Plus className="size-4" /> Add item
          </Button>
        )}
      </div>

      <div className="bg-card overflow-hidden rounded-2xl border shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-muted/40 text-muted-foreground text-xs">
              <tr className="[&>th]:px-4 [&>th]:py-2.5 [&>th]:text-left [&>th]:font-medium [&>th]:whitespace-nowrap">
                <th>Item</th>
                <th>Category</th>
                <th className="!text-right">In stock</th>
                <th className="!text-right">Reorder at</th>
                <th className="!text-right">Unit cost</th>
                <th>Supplier</th>
                <th>Next expiry</th>
                <th className="w-48" />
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
              ) : !items.length ? (
                <tr>
                  <td
                    colSpan={8}
                    className="text-muted-foreground p-10 text-center"
                  >
                    <Boxes className="mx-auto mb-2 size-8 opacity-40" />{" "}
                    {lowOnly || q || category
                      ? "Nothing matches"
                      : "No items yet — add the materials you keep in stock."}
                  </td>
                </tr>
              ) : (
                items.map((item) => (
                  <tr
                    key={item.id}
                    className="hover:bg-muted/40 [&>td]:px-4 [&>td]:py-2.5"
                  >
                    <td>
                      <p className="font-medium">{item.name}</p>
                      {item.sku && (
                        <p className="text-muted-foreground font-mono text-xs">
                          {item.sku}
                        </p>
                      )}
                    </td>
                    <td className="text-muted-foreground whitespace-nowrap">
                      {item.category}
                    </td>
                    <td className="text-right whitespace-nowrap">
                      <span
                        className={cn(
                          "font-semibold tabular-nums",
                          item.low_stock && "text-amber-600",
                        )}
                      >
                        {item.current_stock}
                      </span>{" "}
                      <span className="text-muted-foreground text-xs">
                        {item.unit}
                      </span>
                      {item.low_stock && (
                        <AlertTriangle
                          className="ml-1 inline size-3.5 text-amber-500"
                          aria-label="Low stock"
                        />
                      )}
                    </td>
                    <td className="text-muted-foreground text-right tabular-nums">
                      {item.reorder_level}
                    </td>
                    <td className="text-right tabular-nums">
                      {item.unit_cost != null ? money(item.unit_cost) : "—"}
                    </td>
                    <td className="text-muted-foreground">
                      {item.supplier_name ?? "—"}
                    </td>
                    <td className="text-xs whitespace-nowrap">
                      {item.next_expiry ? formatDay(item.next_expiry) : "—"}
                    </td>
                    <td className="text-right whitespace-nowrap">
                      {canManage && (
                        <>
                          <Button
                            size="sm"
                            variant="outline"
                            className="h-7 text-xs"
                            onClick={() => setMoving({ item, type: "used" })}
                          >
                            <Minus className="size-3.5" /> Use
                          </Button>{" "}
                          <Button
                            size="sm"
                            variant="outline"
                            className="h-7 text-xs"
                            onClick={() =>
                              setMoving({ item, type: "purchase" })
                            }
                          >
                            <Plus className="size-3.5" /> Stock in
                          </Button>
                        </>
                      )}
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="size-7"
                            aria-label={`More for ${item.name}`}
                          >
                            <MoreHorizontal className="size-4" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuItem onClick={() => setHistory(item)}>
                            <History className="size-4" /> History
                          </DropdownMenuItem>
                          {canManage && (
                            <>
                              <DropdownMenuItem
                                onClick={() =>
                                  setMoving({ item, type: "wasted" })
                                }
                              >
                                <Trash2 className="size-4" /> Record wastage
                              </DropdownMenuItem>
                              <DropdownMenuItem
                                onClick={() =>
                                  setMoving({ item, type: "adjustment" })
                                }
                              >
                                <Pencil className="size-4" /> Correct stock
                              </DropdownMenuItem>
                              <DropdownMenuItem
                                onClick={() => setEditing(item)}
                              >
                                <Package className="size-4" /> Edit item
                              </DropdownMenuItem>
                              <DropdownMenuSeparator />
                              <DropdownMenuItem
                                className="text-destructive"
                                onClick={() =>
                                  window.confirm(`Archive ${item.name}?`) &&
                                  update.mutate({ id: item.id, archived: true })
                                }
                              >
                                Archive
                              </DropdownMenuItem>
                            </>
                          )}
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      <ItemDialog
        item={editing}
        clinicId={clinic.id}
        categories={categories}
        onClose={() => setEditing(null)}
      />
      <MovementDialog target={moving} onClose={() => setMoving(null)} />
      <HistoryDialog item={history} onClose={() => setHistory(null)} />
    </div>
  );
}

function Stat({ label, value, tone, onClick }) {
  const Tag = onClick ? "button" : "div";
  return (
    <Tag
      type={onClick ? "button" : undefined}
      onClick={onClick}
      className={cn(
        "bg-card rounded-2xl border p-4 text-left shadow-xs",
        onClick && "hover:border-primary/40",
      )}
    >
      <p className="text-muted-foreground text-xs">{label}</p>
      <p className={cn("mt-1 text-2xl font-semibold tabular-nums", tone)}>
        {value ?? "—"}
      </p>
    </Tag>
  );
}

const blankItem = {
  name: "",
  category: "Consumables",
  unit: "pcs",
  sku: "",
  reorder_level: 0,
  unit_cost: "",
  supplier_id: null,
  notes: "",
  opening_stock: "",
};

function ItemDialog({ item, clinicId, categories, onClose }) {
  const isEdit = !!item?.id;
  const [v, setV] = useState(blankItem);
  const { data: suppliers = [] } = useSuppliers();
  const create = useCreateItem({ onSuccess: onClose });
  const update = useUpdateItem({ onSuccess: onClose });
  useEffect(() => {
    if (item)
      setV(
        item.id
          ? {
              ...blankItem,
              ...item,
              unit_cost: item.unit_cost ?? "",
              sku: item.sku ?? "",
              notes: item.notes ?? "",
            }
          : blankItem,
      );
  }, [item]);
  const set = (patch) => setV((cur) => ({ ...cur, ...patch }));
  const busy = create.isLoading || update.isLoading;
  const submit = (e) => {
    e.preventDefault();
    const body = {
      name: v.name.trim(),
      category: v.category,
      unit: v.unit.trim() || "pcs",
      sku: v.sku || null,
      reorder_level: Number(v.reorder_level) || 0,
      unit_cost: v.unit_cost === "" ? null : Math.round(Number(v.unit_cost)),
      supplier_id: v.supplier_id ?? null,
      notes: v.notes || null,
    };
    if (isEdit) update.mutate({ id: item.id, ...body });
    else
      create.mutate({
        clinic_id: clinicId,
        ...body,
        opening_stock: Number(v.opening_stock) || 0,
      });
  };
  return (
    <Dialog open={!!item} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{isEdit ? "Edit item" : "Add item"}</DialogTitle>
          <DialogDescription>
            You&apos;ll be warned when stock falls to the reorder level.
          </DialogDescription>
        </DialogHeader>
        <form
          id="item-form"
          onSubmit={submit}
          className="grid gap-4 sm:grid-cols-2"
        >
          <div className="space-y-1.5 sm:col-span-2">
            <Label htmlFor="it-name">Name</Label>
            <Input
              id="it-name"
              value={v.name}
              onChange={(e) => set({ name: e.target.value })}
              placeholder="e.g. Composite A2, Gloves (M)"
              required
            />
          </div>
          <div className="space-y-1.5">
            <Label>Category</Label>
            <SimpleSelect
              value={v.category}
              onChange={(c) => set({ category: c ?? "Consumables" })}
              options={categories.map((c) => ({ value: c, label: c }))}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="it-unit">Unit</Label>
            <Input
              id="it-unit"
              value={v.unit}
              onChange={(e) => set({ unit: e.target.value })}
              placeholder="pcs, box, syringe, ml"
            />
          </div>
          {!isEdit && (
            <div className="space-y-1.5">
              <Label htmlFor="it-open">In stock now</Label>
              <Input
                id="it-open"
                type="number"
                min={0}
                value={v.opening_stock}
                onChange={(e) => set({ opening_stock: e.target.value })}
              />
            </div>
          )}
          <div className="space-y-1.5">
            <Label htmlFor="it-reorder">Reorder at</Label>
            <Input
              id="it-reorder"
              type="number"
              min={0}
              value={v.reorder_level}
              onChange={(e) => set({ reorder_level: e.target.value })}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="it-cost">Unit cost (₹)</Label>
            <Input
              id="it-cost"
              type="number"
              min={0}
              value={v.unit_cost}
              onChange={(e) => set({ unit_cost: e.target.value })}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="it-sku">SKU / code</Label>
            <Input
              id="it-sku"
              value={v.sku}
              onChange={(e) => set({ sku: e.target.value })}
            />
          </div>
          <div className="space-y-1.5 sm:col-span-2">
            <Label>Usual supplier</Label>
            <SimpleSelect
              value={v.supplier_id}
              onChange={(id) => set({ supplier_id: id })}
              emptyLabel="None"
              options={suppliers.map((s) => ({ value: s.id, label: s.name }))}
            />
          </div>
        </form>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button
            type="submit"
            form="item-form"
            disabled={!v.name.trim() || busy}
          >
            {busy && <Loader2 className="size-4 animate-spin" />}{" "}
            {isEdit ? "Save" : "Add item"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function MovementDialog({ target, onClose }) {
  const { can } = useMyAccess();
  const { data: suppliers = [] } = useSuppliers();
  const record = useRecordMovement({ onSuccess: onClose });
  const [v, setV] = useState({});
  useEffect(() => {
    if (!target) return;
    setV({
      type: target.type,
      quantity: "",
      sign: "minus",
      unit_cost: target.item.unit_cost ?? "",
      supplier_id: target.item.supplier_id ?? null,
      expiry_date: "",
      movement_date: todayIso(),
      reference: "",
      notes: "",
      create_expense: false,
      payment_method: "cash",
    });
  }, [target]);
  if (!target) return null;
  const { item } = target;
  const set = (patch) => setV((cur) => ({ ...cur, ...patch }));
  const qty = Math.abs(Math.round(Number(v.quantity) || 0));
  const isPurchase = v.type === "purchase";
  const isAdjust = v.type === "adjustment";
  const after =
    item.current_stock +
    (isPurchase || (isAdjust && v.sign === "plus") ? qty : -qty);
  const valid =
    qty > 0 &&
    after >= 0 &&
    (!isAdjust || v.notes.trim()) &&
    (!v.create_expense || Number(v.unit_cost) > 0);
  const submit = (e) => {
    e.preventDefault();
    record.mutate({
      id: item.id,
      type: v.type,
      quantity: isAdjust && v.sign === "minus" ? -qty : qty,
      unit_cost:
        isPurchase && v.unit_cost !== ""
          ? Math.round(Number(v.unit_cost))
          : null,
      supplier_id: isPurchase ? v.supplier_id ?? null : null,
      expiry_date: isPurchase ? v.expiry_date || null : null,
      movement_date: v.movement_date,
      reference: v.reference || null,
      notes: v.notes || null,
      create_expense: isPurchase && v.create_expense,
      payment_method: v.payment_method,
    });
  };

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>
            {MOVE[v.type]?.label ?? "Stock"} · {item.name}
          </DialogTitle>
          <DialogDescription>
            In stock: {item.current_stock} {item.unit}
            {qty > 0 && ` → ${after} ${item.unit} after this`}
          </DialogDescription>
        </DialogHeader>
        <form id="move-form" onSubmit={submit} className="space-y-4">
          <div className="grid grid-cols-4 gap-1.5">
            {Object.entries(MOVE).map(([key, m]) => (
              <button
                key={key}
                type="button"
                onClick={() => set({ type: key })}
                className={cn(
                  "rounded-lg border px-2 py-1.5 text-xs font-medium",
                  v.type === key
                    ? "border-primary bg-primary/10 text-primary"
                    : "text-muted-foreground",
                )}
              >
                {m.verb}
              </button>
            ))}
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="mv-qty">Quantity ({item.unit})</Label>
              <div className="flex gap-1.5">
                {isAdjust && (
                  <SimpleSelect
                    className="w-24"
                    value={v.sign}
                    onChange={(s) => set({ sign: s ?? "minus" })}
                    options={[
                      { value: "plus", label: "Add" },
                      { value: "minus", label: "Remove" },
                    ]}
                  />
                )}
                <Input
                  id="mv-qty"
                  type="number"
                  min={1}
                  value={v.quantity}
                  onChange={(e) => set({ quantity: e.target.value })}
                  autoFocus
                  required
                />
              </div>
              {after < 0 && (
                <p className="text-destructive text-xs">
                  Only {item.current_stock} in stock.
                </p>
              )}
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="mv-date">Date</Label>
              <DatePicker
                id="mv-date"
                max={todayIso()}
                value={v.movement_date}
                onChange={(movement_date) => set({ movement_date })}
              />
            </div>
            {isPurchase && (
              <>
                <div className="space-y-1.5">
                  <Label htmlFor="mv-cost">Cost per {item.unit} (₹)</Label>
                  <Input
                    id="mv-cost"
                    type="number"
                    min={0}
                    value={v.unit_cost}
                    onChange={(e) => set({ unit_cost: e.target.value })}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="mv-exp">Expiry date</Label>
                  <DatePicker
                    id="mv-exp"
                    value={v.expiry_date}
                    onChange={(expiry_date) => set({ expiry_date })}
                    toYear={new Date().getFullYear() + 15}
                    clearable
                  />
                </div>
                <div className="space-y-1.5">
                  <Label>Supplier</Label>
                  <SimpleSelect
                    value={v.supplier_id}
                    onChange={(id) => set({ supplier_id: id })}
                    emptyLabel="None"
                    options={suppliers.map((s) => ({
                      value: s.id,
                      label: s.name,
                    }))}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="mv-ref">Bill no.</Label>
                  <Input
                    id="mv-ref"
                    value={v.reference}
                    onChange={(e) => set({ reference: e.target.value })}
                  />
                </div>
              </>
            )}
            <div className="space-y-1.5 sm:col-span-2">
              <Label htmlFor="mv-notes">
                {isAdjust ? "Reason (required)" : "Notes"}
              </Label>
              <Textarea
                id="mv-notes"
                rows={2}
                value={v.notes}
                onChange={(e) => set({ notes: e.target.value })}
                placeholder={
                  v.type === "wasted" ? "e.g. Expired, contaminated" : ""
                }
              />
            </div>
          </div>
          {isPurchase && can("accounts.manage") && (
            <div className="bg-muted/40 flex flex-wrap items-center gap-3 rounded-xl border p-3 text-sm">
              <label className="flex items-center gap-2">
                <Checkbox
                  checked={v.create_expense}
                  onCheckedChange={(c) => set({ create_expense: !!c })}
                />{" "}
                Add{" "}
                {qty && v.unit_cost
                  ? money(qty * Number(v.unit_cost))
                  : "this purchase"}{" "}
                to expenses
              </label>
              {v.create_expense && (
                <SimpleSelect
                  className="h-8 w-36"
                  value={v.payment_method}
                  onChange={(m) => set({ payment_method: m ?? "cash" })}
                  options={PAYMENT_METHODS}
                />
              )}
            </div>
          )}
        </form>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button
            type="submit"
            form="move-form"
            disabled={!valid || record.isLoading}
          >
            {record.isLoading && <Loader2 className="size-4 animate-spin" />}{" "}
            Save
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function HistoryDialog({ item, onClose }) {
  const { data: moves = [], isLoading } = useMovements(item?.id);
  return (
    <Dialog open={!!item} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>{item?.name} · history</DialogTitle>
          <DialogDescription>
            Every change to this item&apos;s stock, newest first.
          </DialogDescription>
        </DialogHeader>
        <div className="max-h-[60vh] overflow-y-auto">
          {isLoading ? (
            <p className="text-muted-foreground text-sm">Loading…</p>
          ) : (
            <table className="w-full text-sm">
              <tbody className="divide-y">
                {moves.map((m) => (
                  <tr key={m.id} className="[&>td]:py-2 [&>td]:pr-3">
                    <td className="text-muted-foreground text-xs whitespace-nowrap">
                      {formatDay(m.movement_date)}
                    </td>
                    <td>{MOVE[m.type]?.verb}</td>
                    <td
                      className={cn(
                        "text-right font-medium tabular-nums",
                        m.quantity > 0 ? "text-emerald-600" : "text-red-600",
                      )}
                    >
                      {m.quantity > 0 ? "+" : ""}
                      {m.quantity}
                    </td>
                    <td className="text-muted-foreground text-xs">
                      {[
                        m.supplier_name,
                        m.reference,
                        m.notes,
                        m.expiry_date && `exp. ${formatDay(m.expiry_date)}`,
                        m.expense_id && "in expenses",
                      ]
                        .filter(Boolean)
                        .join(" · ")}
                    </td>
                    <td className="text-muted-foreground text-xs whitespace-nowrap">
                      {m.created_by_name}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}

function ReportTab({ clinic }) {
  const [range, setRange] = useState(() => rangePreset("this_month"));
  const { data: r, isLoading } = useInventoryReport(
    { clinic_id: clinic.id, ...range },
    { enabled: !!(range.from && range.to) },
  );
  const wastage = (r?.usage ?? []).reduce((s, u) => s + u.wastage_value, 0);
  const purchases = (r?.usage ?? []).reduce((s, u) => s + u.purchase_cost, 0);
  return (
    <div className="space-y-4">
      <RangeFilter range={range} onChange={setRange} />
      <div className="grid grid-cols-2 gap-3 md:grid-cols-3">
        <Stat label="Bought in this period" value={money(purchases)} />
        <Stat
          label="Wastage value"
          value={money(wastage)}
          tone={wastage ? "text-red-600" : ""}
        />
        <Stat label="Expiring in 60 days" value={r?.expiring.length} />
      </div>
      <div className="bg-card overflow-hidden rounded-2xl border shadow-xs">
        <table className="w-full text-sm">
          <thead className="bg-muted/40 text-muted-foreground text-xs">
            <tr className="[&>th]:px-4 [&>th]:py-2.5 [&>th]:text-left [&>th]:font-medium">
              <th>Item</th>
              <th className="!text-right">Used</th>
              <th className="!text-right">Wasted</th>
              <th className="!text-right">Purchased</th>
              <th className="!text-right">Purchase cost</th>
              <th className="!text-right">Wastage value</th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {isLoading ? (
              <tr>
                <td
                  colSpan={6}
                  className="text-muted-foreground p-8 text-center"
                >
                  Loading…
                </td>
              </tr>
            ) : !r?.usage.length ? (
              <tr>
                <td
                  colSpan={6}
                  className="text-muted-foreground p-10 text-center"
                >
                  No stock movements in this period
                </td>
              </tr>
            ) : (
              r.usage.map((u) => (
                <tr key={u.id} className="[&>td]:px-4 [&>td]:py-2">
                  <td className="font-medium">{u.name}</td>
                  <td className="text-right tabular-nums">
                    {u.used}{" "}
                    <span className="text-muted-foreground text-xs">
                      {u.unit}
                    </span>
                  </td>
                  <td
                    className={cn(
                      "text-right tabular-nums",
                      u.wasted > 0 && "text-red-600",
                    )}
                  >
                    {u.wasted}
                  </td>
                  <td className="text-right tabular-nums">{u.purchased}</td>
                  <td className="text-right tabular-nums">
                    {money(u.purchase_cost)}
                  </td>
                  <td className="text-right tabular-nums">
                    {money(u.wastage_value)}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
      {r?.expiring.length > 0 && (
        <section className="bg-card rounded-2xl border p-5 shadow-xs">
          <h3 className="mb-2 font-semibold">Expiring soon</h3>
          <ul className="divide-y text-sm">
            {r.expiring.map((e) => (
              <li key={e.id} className="flex justify-between py-1.5">
                <span>
                  {e.name}{" "}
                  <span className="text-muted-foreground text-xs">
                    ({e.current_stock} {e.unit} in stock)
                  </span>
                </span>
                <span className="text-red-600">{formatDay(e.expiry_date)}</span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}

function SuppliersTab() {
  const { can } = useMyAccess();
  const { data: suppliers = [] } = useSuppliers({ include_archived: "true" });
  const update = useUpdateSupplier();
  const [editing, setEditing] = useState(null);
  return (
    <div className="space-y-3">
      {can("inventory.manage") && (
        <div className="flex justify-end">
          <Button onClick={() => setEditing({})}>
            <Plus className="size-4" /> Add supplier
          </Button>
        </div>
      )}
      <div className="bg-card overflow-hidden rounded-2xl border shadow-xs">
        <table className="w-full text-sm">
          <thead className="bg-muted/40 text-muted-foreground text-xs">
            <tr className="[&>th]:px-4 [&>th]:py-2.5 [&>th]:text-left [&>th]:font-medium">
              <th>Supplier</th>
              <th>Contact</th>
              <th>Phone</th>
              <th>Email</th>
              <th className="!text-right">Items</th>
              <th />
            </tr>
          </thead>
          <tbody className="divide-y">
            {!suppliers.length ? (
              <tr>
                <td
                  colSpan={6}
                  className="text-muted-foreground p-10 text-center"
                >
                  <Truck className="mx-auto mb-2 size-8 opacity-40" /> No
                  suppliers yet
                </td>
              </tr>
            ) : (
              suppliers.map((s) => (
                <tr
                  key={s.id}
                  className={cn(
                    "[&>td]:px-4 [&>td]:py-2.5",
                    s.archived_at && "opacity-50",
                  )}
                >
                  <td className="font-medium">{s.name}</td>
                  <td>{s.contact_person ?? "—"}</td>
                  <td className="font-mono text-xs">{s.phone ?? "—"}</td>
                  <td className="text-muted-foreground">{s.email ?? "—"}</td>
                  <td className="text-right tabular-nums">{s.item_count}</td>
                  <td className="text-right">
                    {can("inventory.manage") && (
                      <>
                        <Button
                          variant="ghost"
                          size="sm"
                          className="h-7 text-xs"
                          onClick={() => setEditing(s)}
                        >
                          Edit
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          className="h-7 text-xs"
                          onClick={() =>
                            update.mutate({
                              id: s.id,
                              archived: !s.archived_at,
                            })
                          }
                        >
                          {s.archived_at ? "Restore" : "Archive"}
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
        title={editing?.id ? "Edit supplier" : "Add supplier"}
        value={editing}
        onClose={() => setEditing(null)}
        useCreate={useCreateSupplier}
        useUpdate={useUpdateSupplier}
      />
    </div>
  );
}

// Shared by suppliers and labs.
export function ContactDialog({
  title,
  value,
  onClose,
  useCreate,
  useUpdate,
  withAddress = false,
}) {
  const [v, setV] = useState({});
  const create = useCreate({ onSuccess: onClose });
  const update = useUpdate({ onSuccess: onClose });
  useEffect(() => {
    if (value)
      setV({
        name: "",
        contact_person: "",
        phone: "",
        email: "",
        address: "",
        notes: "",
        ...value,
      });
  }, [value]);
  const busy = create.isLoading || update.isLoading;
  const set = (patch) => setV((cur) => ({ ...cur, ...patch }));
  const submit = (e) => {
    e.preventDefault();
    const body = {
      name: v.name.trim(),
      contact_person: v.contact_person || null,
      phone: v.phone || null,
      email: v.email || null,
      notes: v.notes || null,
      ...(withAddress ? { address: v.address || null } : {}),
    };
    if (value?.id) update.mutate({ id: value.id, ...body });
    else create.mutate(body);
  };
  return (
    <Dialog open={!!value} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription className="sr-only">
            Contact details
          </DialogDescription>
        </DialogHeader>
        <form
          id="contact-form"
          onSubmit={submit}
          className="grid gap-3 sm:grid-cols-2"
        >
          <div className="space-y-1.5 sm:col-span-2">
            <Label htmlFor="ct-name">Name</Label>
            <Input
              id="ct-name"
              value={v.name ?? ""}
              onChange={(e) => set({ name: e.target.value })}
              required
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="ct-person">Contact person</Label>
            <Input
              id="ct-person"
              value={v.contact_person ?? ""}
              onChange={(e) => set({ contact_person: e.target.value })}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="ct-phone">Phone</Label>
            <Input
              id="ct-phone"
              value={v.phone ?? ""}
              onChange={(e) => set({ phone: e.target.value })}
            />
          </div>
          <div className="space-y-1.5 sm:col-span-2">
            <Label htmlFor="ct-email">Email</Label>
            <Input
              id="ct-email"
              type="email"
              value={v.email ?? ""}
              onChange={(e) => set({ email: e.target.value })}
            />
          </div>
          {withAddress && (
            <div className="space-y-1.5 sm:col-span-2">
              <Label htmlFor="ct-address">Address</Label>
              <Textarea
                id="ct-address"
                rows={2}
                value={v.address ?? ""}
                onChange={(e) => set({ address: e.target.value })}
              />
            </div>
          )}
        </form>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button
            type="submit"
            form="contact-form"
            disabled={!v.name?.trim() || busy}
          >
            {busy && <Loader2 className="size-4 animate-spin" />} Save
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
