"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { FileText, Plus, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { SimpleSelect } from "@/features/leads/components/shared";
import { useCurrentClinic, useInvoices } from "@/hooks/use-accounts";
import { useMyAccess } from "@/hooks/use-leads-module";
import { cn } from "@/lib/utils";
import { formatDay, money, rangePreset } from "../lib";
import InvoiceFormDialog from "./invoice-form-dialog";
import RangeFilter from "./range-filter";

export const PAYMENT_STATUS = {
  paid: { label: "Paid", className: "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300" },
  partially_paid: { label: "Partly paid", className: "border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-300" },
  unpaid: { label: "Unpaid", className: "border-sky-500/30 bg-sky-500/10 text-sky-700 dark:text-sky-300" },
  cancelled: { label: "Cancelled", className: "bg-muted text-muted-foreground line-through" },
};

export function PaymentStatus({ status }) {
  const s = PAYMENT_STATUS[status] ?? PAYMENT_STATUS.unpaid;
  return <span className={cn("rounded-full border px-2 py-0.5 text-xs font-medium whitespace-nowrap", s.className)}>{s.label}</span>;
}

function useDebounced(value, ms = 300) {
  const [v, setV] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setV(value), ms);
    return () => clearTimeout(t);
  }, [value, ms]);
  return v;
}

export default function InvoicesPage() {
  const router = useRouter();
  const { clinic } = useCurrentClinic();
  const { can } = useMyAccess();
  const [range, setRange] = useState(() => rangePreset("this_month"));
  const [status, setStatus] = useState(null);
  const [search, setSearch] = useState("");
  const q = useDebounced(search);
  const [page, setPage] = useState(1);
  const [creating, setCreating] = useState(false);
  const { data: res, isLoading } = useInvoices({ clinic_id: clinic?.id, ...range, status, q: q || undefined, page, limit: 25 }, { enabled: !!clinic });
  const invoices = res?.data ?? [];
  const meta = res?.meta;
  const pages = meta ? Math.max(1, Math.ceil(meta.total / meta.limit)) : 1;
  useEffect(() => setPage(1), [clinic?.id, range.from, range.to, status, q]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-3xl font-bold tracking-tight">Invoices</h2>
          <p className="text-muted-foreground text-sm">Printable patient invoices, numbered across the practice.</p>
        </div>
        {can("billing.manage") && (
          <Button onClick={() => setCreating(true)} disabled={!clinic}>
            <Plus className="size-4" /> New invoice
          </Button>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <RangeFilter range={range} onChange={setRange} />
        <SimpleSelect
          className="w-40"
          value={status}
          onChange={setStatus}
          emptyLabel="All invoices"
          options={[
            { value: "issued", label: "Issued" },
            { value: "cancelled", label: "Cancelled" },
          ]}
        />
        <div className="relative min-w-48 flex-1">
          <Search className="text-muted-foreground absolute top-1/2 left-2.5 size-4 -translate-y-1/2" />
          <Input className="h-9 pl-8" placeholder="Invoice no., patient name or phone" value={search} onChange={(e) => setSearch(e.target.value)} />
        </div>
      </div>

      <div className="bg-card overflow-hidden rounded-2xl border shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-muted/40 text-muted-foreground text-xs">
              <tr className="[&>th]:px-4 [&>th]:py-2.5 [&>th]:text-left [&>th]:font-medium [&>th]:whitespace-nowrap">
                <th>Invoice</th>
                <th>Date</th>
                <th>Patient</th>
                <th>For</th>
                <th className="!text-right">Total</th>
                <th className="!text-right">Paid</th>
                <th className="!text-right">Balance</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {isLoading ? (
                <tr>
                  <td colSpan={8} className="text-muted-foreground p-8 text-center">
                    Loading…
                  </td>
                </tr>
              ) : !invoices.length ? (
                <tr>
                  <td colSpan={8} className="text-muted-foreground p-10 text-center">
                    <FileText className="mx-auto mb-2 size-8 opacity-40" /> No invoices in this period
                  </td>
                </tr>
              ) : (
                invoices.map((inv) => (
                  <tr key={inv.id} className="hover:bg-muted/40 cursor-pointer [&>td]:px-4 [&>td]:py-2.5" onClick={() => router.push(`/accounts/invoices/${inv.id}`)}>
                    <td className="font-mono text-xs whitespace-nowrap">
                      <Link href={`/accounts/invoices/${inv.id}`} className="hover:underline" onClick={(e) => e.stopPropagation()}>
                        {inv.number}
                      </Link>
                    </td>
                    <td className="whitespace-nowrap">{formatDay(inv.issue_date)}</td>
                    <td>
                      <p className="font-medium capitalize">{inv.patient_name}</p>
                      <p className="text-muted-foreground font-mono text-xs">{inv.patient_phone}</p>
                    </td>
                    <td className="text-muted-foreground max-w-56 truncate">{inv.service_name ?? inv.items?.[0]?.description}</td>
                    <td className="text-right font-medium tabular-nums">{money(inv.total)}</td>
                    <td className="text-right tabular-nums">{money(inv.paid)}</td>
                    <td className={cn("text-right tabular-nums", inv.balance_due > 0 && inv.status === "issued" && "text-amber-600")}>{money(inv.balance_due)}</td>
                    <td>
                      <PaymentStatus status={inv.payment_status} />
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
              <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => setPage(page - 1)}>
                Previous
              </Button>
              <Button variant="outline" size="sm" disabled={page >= pages} onClick={() => setPage(page + 1)}>
                Next
              </Button>
            </div>
          </div>
        )}
      </div>

      <InvoiceFormDialog open={creating} onOpenChange={setCreating} clinic={clinic} />
    </div>
  );
}
