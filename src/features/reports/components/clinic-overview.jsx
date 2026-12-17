"use client";
import { useState } from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { Bar, BarChart, CartesianGrid, XAxis, YAxis } from "recharts";
import { ChartContainer, ChartLegend, ChartLegendContent, ChartTooltip, ChartTooltipContent } from "@/components/ui/chart";
import { rupee } from "@/lib/intl";
import { cn } from "@/lib/utils";
import { getClinicOverview } from "@/services/clinic-report-service";
import { PRESETS, presetRange } from "../lib";

const moneyConfig = {
  collected: { label: "Collected", color: "var(--series-1)" },
  billed: { label: "Billed", color: "var(--series-2)" },
};
const countConfig = {
  new_patients: { label: "New patients", color: "var(--series-1)" },
  appointments: { label: "Appointments", color: "var(--series-2)" },
};
const monthLabel = (m) => new Date(`${m}-01T00:00:00`).toLocaleDateString("en-IN", { month: "short" });
// Indian short form for axis ticks: 1.5Cr, 75L, 40k.
const compact = (n) => {
  const short = (v, unit) => `${v >= 10 ? Math.round(v) : Number(v.toFixed(1))}${unit}`;
  if (n >= 1e7) return short(n / 1e7, "Cr");
  if (n >= 1e5) return short(n / 1e5, "L");
  if (n >= 1e3) return short(n / 1e3, "k");
  return String(n);
};
const pct = (a, b) => (b ? `${Math.round((100 * a) / b)}%` : "–");

// The clinic's numbers for a period plus 12-month trends.
export default function ClinicOverview({ clinic }) {
  const [preset, setPreset] = useState("this-month");
  const range = presetRange(preset);
  const { data, isLoading } = useQuery({
    queryKey: ["clinic-overview", clinic?.id, range.from, range.to],
    queryFn: () => getClinicOverview({ clinic_id: clinic.id, ...range }),
    enabled: !!clinic?.id,
    select: (r) => r.data,
    keepPreviousData: true,
  });

  return (
    <section className="space-y-4 [--series-1:#257de0] [--series-2:#f47230] dark:[--series-1:#338ced] dark:[--series-2:#e76624]">
      <div className="flex flex-wrap items-center gap-2">
        <h2 className="mr-auto text-lg font-semibold">Clinic performance</h2>
        {PRESETS.map((p) => (
          <button
            key={p.key}
            type="button"
            onClick={() => setPreset(p.key)}
            className={cn("rounded-full border px-3 py-1 text-sm", preset === p.key ? "border-primary bg-primary text-primary-foreground" : "hover:bg-muted")}
          >
            {p.label}
          </button>
        ))}
        <Link href="/reports" className="ml-2 text-sm text-primary underline-offset-4 hover:underline">
          All reports
        </Link>
      </div>

      {isLoading || !data ? (
        <div className="h-72 animate-pulse rounded-2xl border bg-card" />
      ) : (
        <>
          <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
            <Stat label="Collected" value={rupee.format(data.collected)} />
            <Stat label="Billed" value={rupee.format(data.billed)} sub={data.discounts ? `after ${rupee.format(data.discounts)} discounts` : null} />
            <Stat label="Outstanding now" value={rupee.format(data.outstanding)} sub={`${data.outstanding_patients} patients`} href="/reports?report=outstanding" />
            <Stat label="New patients" value={data.new_patients} />
            <Stat
              label="Appointments"
              value={data.appointments.total}
              sub={data.appointments.total ? `${data.appointments.completed} done · ${data.appointments.cancelled} cancelled` : null}
            />
            <Stat
              label="Plans started"
              value={pct(data.plans.started, data.plans.planned)}
              sub={data.plans.planned ? `${data.plans.started} of ${data.plans.planned} items · ${data.plans.approved} approved` : "No plans"}
            />
          </div>

          <div className="grid gap-4 xl:grid-cols-2">
            <ChartCard title="Collected and billed, last 12 months">
              <ChartContainer config={moneyConfig} className="h-64 w-full">
                <BarChart data={data.monthly} barGap={2} margin={{ left: 0, right: 8 }}>
                  <CartesianGrid vertical={false} />
                  <XAxis dataKey="month" tickFormatter={monthLabel} tickLine={false} axisLine={false} tickMargin={8} />
                  <YAxis tickFormatter={compact} tickLine={false} axisLine={false} width={48} />
                  <ChartTooltip cursor={{ fillOpacity: 0.08 }} content={<ChartTooltipContent labelFormatter={(m) => monthLabel(m)} formatter={moneyFormatter} />} />
                  <ChartLegend content={<ChartLegendContent />} />
                  <Bar dataKey="collected" fill="var(--color-collected)" radius={[4, 4, 0, 0]} maxBarSize={18} />
                  <Bar dataKey="billed" fill="var(--color-billed)" radius={[4, 4, 0, 0]} maxBarSize={18} />
                </BarChart>
              </ChartContainer>
            </ChartCard>
            <ChartCard title="New patients and appointments, last 12 months">
              <ChartContainer config={countConfig} className="h-64 w-full">
                <BarChart data={data.monthly} barGap={2} margin={{ left: 0, right: 8 }}>
                  <CartesianGrid vertical={false} />
                  <XAxis dataKey="month" tickFormatter={monthLabel} tickLine={false} axisLine={false} tickMargin={8} />
                  <YAxis allowDecimals={false} tickLine={false} axisLine={false} width={32} />
                  <ChartTooltip cursor={{ fillOpacity: 0.08 }} content={<ChartTooltipContent labelFormatter={(m) => monthLabel(m)} />} />
                  <ChartLegend content={<ChartLegendContent />} />
                  <Bar dataKey="new_patients" fill="var(--color-new_patients)" radius={[4, 4, 0, 0]} maxBarSize={18} />
                  <Bar dataKey="appointments" fill="var(--color-appointments)" radius={[4, 4, 0, 0]} maxBarSize={18} />
                </BarChart>
              </ChartContainer>
            </ChartCard>
            <ChartCard title="Collection by treatment">
              <Ranked rows={data.services.map((s) => ({ label: s.name, value: s.amount }))} format={rupee.format} empty="No payments in this period." />
            </ChartCard>
            <ChartCard title="Where new patients came from">
              <Ranked rows={data.sources.map((s) => ({ label: s.source, value: s.patients }))} format={String} empty="No new patients in this period." />
            </ChartCard>
          </div>
        </>
      )}
    </section>
  );
}

function moneyFormatter(value, name, item) {
  return (
    <div className="flex w-full items-center gap-2">
      <span className="size-2.5 rounded-[2px]" style={{ background: item.color }} />
      <span className="text-muted-foreground">{moneyConfig[name]?.label ?? name}</span>
      <span className="ml-auto font-medium tabular-nums">{rupee.format(value)}</span>
    </div>
  );
}

function Stat({ label, value, sub, href }) {
  const inner = (
    <div className="h-full rounded-2xl border bg-card p-4 transition-colors hover:border-primary/40">
      <p className="text-sm text-muted-foreground">{label}</p>
      <p className="mt-1 text-2xl font-semibold tabular-nums">{value}</p>
      {sub ? <p className="mt-0.5 text-xs text-muted-foreground">{sub}</p> : null}
    </div>
  );
  return href ? <Link href={href}>{inner}</Link> : inner;
}

function ChartCard({ title, children }) {
  return (
    <div className="rounded-2xl border bg-card p-4">
      <h3 className="mb-3 text-sm font-medium">{title}</h3>
      {children}
    </div>
  );
}

// Horizontal bars in plain HTML: label, bar, value.
function Ranked({ rows, format, empty }) {
  if (!rows.length) return <p className="py-8 text-center text-sm text-muted-foreground">{empty}</p>;
  const max = Math.max(...rows.map((r) => r.value), 1);
  return (
    <ul className="space-y-2">
      {rows.map((r) => (
        <li key={r.label} className="grid grid-cols-[minmax(0,10rem)_1fr_auto] items-center gap-3 text-sm" title={`${r.label}: ${format(r.value)}`}>
          <span className="truncate">{r.label}</span>
          <span className="h-2.5 rounded-r-[4px] bg-[var(--series-1)]" style={{ width: `${Math.max(2, (100 * r.value) / max)}%` }} />
          <span className="tabular-nums text-muted-foreground">{format(r.value)}</span>
        </li>
      ))}
    </ul>
  );
}
