"use client";
import Link from "next/link";
import { ArrowLeft, Ban, Printer } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useCancelInvoice, useInvoice } from "@/hooks/use-accounts";
import { useMyAccess } from "@/hooks/use-leads-module";
import { formatDay, methodLabel, money } from "../lib";
import { PaymentStatus } from "./invoices-page";
import { usePrintSettings } from "@/features/print/components/print-sheet";

// Printable invoice. The toolbar is hidden when printing; the sheet prints
// on A4 with no app chrome (print styles in globals.css hide the layout).
export default function InvoiceView({ id }) {
  const { data: inv, isLoading } = useInvoice(id);
  const { can } = useMyAccess();
  const cancel = useCancelInvoice();
  const { data: print } = usePrintSettings(inv?.clinic_id);
  const logo = print?.logo_path ? `${process.env.NEXT_PUBLIC_IMAGE_DOMAIN}/${print.logo_path}` : null;

  if (isLoading) return <p className="text-muted-foreground text-sm">Loading invoice…</p>;
  if (!inv) return <p className="text-muted-foreground text-sm">Invoice not found.</p>;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 print:hidden">
        <Link href="/accounts/invoices" className="text-muted-foreground hover:text-foreground inline-flex items-center gap-1 text-sm">
          <ArrowLeft className="size-4" /> Invoices
        </Link>
        <div className="flex gap-2">
          {inv.status === "issued" && can("billing.manage") && (
            <Button
              variant="outline"
              onClick={() => {
                const reason = window.prompt("Why is this invoice being cancelled?");
                if (reason?.trim()) cancel.mutate({ id: inv.id, reason: reason.trim() });
              }}
            >
              <Ban className="size-4" /> Cancel invoice
            </Button>
          )}
          <Button onClick={() => window.print()}>
            <Printer className="size-4" /> Print
          </Button>
        </div>
      </div>

      <article className="invoice-sheet bg-card mx-auto max-w-3xl rounded-2xl border p-8 shadow-xs print:max-w-none print:rounded-none print:border-0 print:p-0 print:shadow-none">
        <header className="flex flex-wrap items-start justify-between gap-6 border-b pb-6">
          <div className="flex items-start gap-3">
            {logo ? <img src={logo} alt="" className="h-14 w-14 object-contain" /> : null}
            <div>
              <h1 className="text-2xl font-bold tracking-tight" style={print?.saved ? { color: print.accent_color } : undefined}>
                {inv.clinic_name}
              </h1>
              <p className="text-muted-foreground max-w-xs text-sm">{inv.clinic_address}</p>
              {print?.phone || print?.email ? <p className="text-muted-foreground text-sm">{[print.phone, print.email].filter(Boolean).join(" · ")}</p> : null}
              {print?.gstin ? <p className="text-muted-foreground text-sm">GSTIN {print.gstin}</p> : null}
            </div>
          </div>
          <div className="text-right">
            <p className="text-muted-foreground text-xs font-semibold tracking-widest uppercase">Invoice</p>
            <p className="font-mono text-lg font-semibold">{inv.number}</p>
            <div className="mt-1 print:hidden">
              <PaymentStatus status={inv.payment_status} />
            </div>
            {inv.status === "cancelled" && <p className="mt-1 text-sm font-semibold text-red-600">CANCELLED</p>}
          </div>
        </header>

        <section className="grid gap-4 py-6 text-sm sm:grid-cols-2">
          <div>
            <p className="text-muted-foreground text-xs uppercase">Billed to</p>
            <p className="font-semibold capitalize">{inv.patient_name}</p>
            <p className="font-mono">{inv.patient_phone}</p>
          </div>
          <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 sm:justify-self-end">
            <dt className="text-muted-foreground">Invoice date</dt>
            <dd className="text-right">{formatDay(inv.issue_date)}</dd>
            {inv.due_date && (
              <>
                <dt className="text-muted-foreground">Due date</dt>
                <dd className="text-right">{formatDay(inv.due_date)}</dd>
              </>
            )}
            {inv.service_name && (
              <>
                <dt className="text-muted-foreground">Treatment</dt>
                <dd className="text-right">{inv.service_name}</dd>
              </>
            )}
          </dl>
        </section>

        <table className="w-full text-sm">
          <thead>
            <tr className="border-y text-left text-xs uppercase [&>th]:py-2">
              <th>#</th>
              <th>Description</th>
              <th className="text-right">Qty</th>
              <th className="text-right">Rate</th>
              <th className="text-right">Amount</th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {inv.items.map((item, i) => (
              <tr key={i} className="[&>td]:py-2">
                <td className="text-muted-foreground w-8">{i + 1}</td>
                <td>{item.description}</td>
                <td className="text-right tabular-nums">{item.quantity}</td>
                <td className="text-right tabular-nums">{money(item.unit_price)}</td>
                <td className="text-right tabular-nums">{money(item.quantity * item.unit_price)}</td>
              </tr>
            ))}
          </tbody>
        </table>

        <section className="mt-4 ml-auto w-full max-w-xs space-y-1.5 text-sm">
          <Line label="Subtotal" value={money(inv.subtotal)} />
          {inv.discount > 0 && <Line label="Discount" value={`− ${money(inv.discount)}`} />}
          {inv.tax_amount > 0 && <Line label={`GST (${inv.tax_percent}%)`} value={money(inv.tax_amount)} />}
          <div className="flex justify-between border-t pt-2 text-base font-semibold">
            <span>Total</span>
            <span className="tabular-nums">{money(inv.total)}</span>
          </div>
          {inv.treatment_id && (
            <>
              <Line label="Paid" value={money(inv.paid)} />
              <div className="flex justify-between font-semibold">
                <span>Balance due</span>
                <span className="tabular-nums">{money(inv.balance_due)}</span>
              </div>
            </>
          )}
        </section>

        {inv.payments.length > 0 && (
          <section className="mt-6 text-sm">
            <p className="text-muted-foreground mb-1 text-xs uppercase">Payments received</p>
            <ul className="divide-y rounded-lg border">
              {inv.payments.map((p) => (
                <li key={p.id} className="flex justify-between px-3 py-1.5">
                  <span>
                    {formatDay(p.created_at)} · {methodLabel(p.payment_method)}
                    {p.advance_used > 0 && ` · ${money(p.advance_used)} from advance`}
                  </span>
                  <span className="tabular-nums">{money(p.amount_paid + (p.advance_used ?? 0))}</span>
                </li>
              ))}
            </ul>
          </section>
        )}

        {inv.notes && <p className="text-muted-foreground mt-6 text-sm whitespace-pre-wrap">{inv.notes}</p>}
        {inv.status === "cancelled" && inv.cancelled_reason && <p className="mt-4 text-sm text-red-600">Cancelled: {inv.cancelled_reason}</p>}
        <footer className="text-muted-foreground mt-10 border-t pt-4 text-center text-xs">This is a computer-generated invoice.</footer>
        {print?.signature_path ? (
          <div className="mt-10 flex justify-end">
            <div className="text-center text-sm">
              <img src={`${process.env.NEXT_PUBLIC_IMAGE_DOMAIN}/${print.signature_path}`} alt="" className="mx-auto h-12 object-contain" />
              <p className="border-t pt-1 font-semibold">{print.doctor_name}</p>
            </div>
          </div>
        ) : null}
        {print?.footer_text ? <p className="text-muted-foreground mt-6 border-t pt-2 text-center text-xs">{print.footer_text}</p> : null}
      </article>
    </div>
  );
}

function Line({ label, value }) {
  return (
    <div className="flex justify-between">
      <span className="text-muted-foreground">{label}</span>
      <span className="tabular-nums">{value}</span>
    </div>
  );
}
