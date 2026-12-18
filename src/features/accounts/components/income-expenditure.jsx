"use client";
import { useState } from "react";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { useAccountsSummary, useCurrentClinic } from "@/hooks/use-accounts";
import { SimpleSelect } from "@/features/leads/components/shared";
import { cn } from "@/lib/utils";
import { methodLabel, money, rangePreset } from "../lib";
import RangeFilter from "./range-filter";

const ALL = "__all_clinics__";
const monthLabel = (m) => new Date(`${m}-01T00:00:00`).toLocaleDateString("en-IN", { month: "short", year: "2-digit" });
const compact = (v) => new Intl.NumberFormat("en-IN", { notation: "compact", maximumFractionDigits: 1 }).format(v);
// Chart slots from the theme (globals.css): income takes the brand green, expenses blue.
const SERIES = [
  { key: "income", label: "Income", color: "var(--chart-1)" },
  { key: "expenses", label: "Expenses", color: "var(--chart-2)" },
];

function MonthTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null;
  const row = payload[0].payload;
  return (
    <div className="bg-popover text-popover-foreground min-w-44 rounded-xl border px-3 py-2 text-xs shadow-md">
      <p className="mb-1.5 font-medium">{label}</p>
      {SERIES.map((s) => (
        <div key={s.key} className="flex items-center justify-between gap-4 py-0.5">
          <span className="flex items-center gap-2">
            <span className="size-2.5 rounded-full" style={{ background: s.color }} />
            <span className="text-muted-foreground">{s.label}</span>
          </span>
          <span className="font-medium tabular-nums">{money(row[s.key])}</span>
        </div>
      ))}
      <div className="mt-1.5 flex items-center justify-between gap-4 border-t pt-1.5">
        <span className="text-muted-foreground">Net</span>
        <span className="font-medium tabular-nums">{money(row.net)}</span>
      </div>
    </div>
  );
}

function SeriesLegend() {
  return (
    <div className="flex items-center gap-4 text-xs">
      {SERIES.map((s) => (
        <span key={s.key} className="text-muted-foreground flex items-center gap-1.5">
          <span className="size-2.5 rounded-full" style={{ background: s.color }} />
          {s.label}
        </span>
      ))}
    </div>
  );
}

// Income (patient payments) against expenses, by month, method and category.
export default function IncomeExpenditure() {
  const { clinic, clinics } = useCurrentClinic();
  const [range, setRange] = useState(() => rangePreset("this_fy"));
  const [scope, setScope] = useState(null); // null = header clinic, ALL = every clinic
  const clinicId = scope === ALL ? undefined : clinic?.id;
  const { data: s, isLoading } = useAccountsSummary({ clinic_id: clinicId, ...range }, { enabled: scope === ALL || !!clinic });

  const cards = [
    { label: "Income", value: s?.income, dot: "var(--chart-1)" },
    { label: "Expenses", value: s?.expenses, dot: "var(--chart-2)" },
    { label: s && s.net < 0 ? "Net loss" : "Net profit", value: s ? Math.abs(s.net) : null, tone: s && s.net < 0 ? "text-red-600" : "text-foreground", strong: true },
  ];

  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-3xl font-bold tracking-tight">Income &amp; expenditure</h2>
        <p className="text-muted-foreground text-sm">Money received from patients against what the clinic spent.</p>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <RangeFilter range={range} onChange={setRange} />
        {clinics.length > 1 && (
          <SimpleSelect
            className="w-48"
            value={scope}
            onChange={setScope}
            emptyLabel={clinic ? clinic.name : "This clinic"}
            options={[{ value: ALL, label: "All clinics" }]}
          />
        )}
      </div>

      <div className="grid gap-3 sm:grid-cols-3">
        {cards.map((c) => (
          <div key={c.label} className={cn("bg-card rounded-2xl border p-5 shadow-xs", c.strong && "border-primary/40 bg-primary/5")}>
            <p className="text-muted-foreground flex items-center gap-2 text-sm">
              {c.dot && <span className="size-2.5 rounded-full" style={{ background: c.dot }} />}
              {c.label}
            </p>
            <p className={cn("mt-1 text-3xl font-semibold tabular-nums", c.tone)}>{c.value == null ? "—" : money(c.value)}</p>
          </div>
        ))}
      </div>

      <section className="bg-card rounded-2xl border p-5 shadow-xs">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <h3 className="font-semibold">Month by month</h3>
          <SeriesLegend />
        </div>
        {isLoading ? (
          <p className="text-muted-foreground text-sm">Loading…</p>
        ) : !s?.by_month.length ? (
          <p className="text-muted-foreground py-10 text-center text-sm">Nothing recorded in this period</p>
        ) : (
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={s.by_month.map((m) => ({ ...m, label: monthLabel(m.month) }))} margin={{ top: 4, left: 4, right: 4 }} barGap={2} barCategoryGap="28%">
                <CartesianGrid vertical={false} stroke="var(--border)" strokeOpacity={0.6} />
                <XAxis dataKey="label" tickLine={false} axisLine={false} fontSize={12} tickMargin={8} tick={{ fill: "var(--muted-foreground)" }} />
                <YAxis tickFormatter={(v) => `₹${compact(v)}`} tickLine={false} axisLine={false} fontSize={12} width={56} tick={{ fill: "var(--muted-foreground)" }} />
                <Tooltip content={<MonthTooltip />} cursor={{ fill: "var(--muted)", opacity: 0.5 }} />
                {SERIES.map((ser) => (
                  <Bar key={ser.key} dataKey={ser.key} name={ser.label} fill={ser.color} maxBarSize={24} radius={[4, 4, 0, 0]} />
                ))}
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </section>

      <div className="grid gap-4 lg:grid-cols-3">
        <Breakdown title="Income by payment method" rows={(s?.income_by_method ?? []).map((r) => ({ key: r.method, label: methodLabel(r.method), amount: r.amount, sub: `${r.count} payments`, color: "var(--chart-1)" }))} />
        <Breakdown title="Top treatments by income" rows={(s?.income_by_service ?? []).map((r) => ({ key: r.name, label: r.name, amount: r.amount, color: "var(--chart-2)" }))} />
        <Breakdown title="Expenses by category" rows={(s?.expenses_by_category ?? []).map((r) => ({ key: r.id, label: r.name, amount: r.amount, sub: `${r.count} entries`, color: r.color }))} />
      </div>

      <section className="bg-card overflow-hidden rounded-2xl border shadow-xs">
        <table className="w-full text-sm">
          <thead className="bg-muted/40 text-muted-foreground text-xs">
            <tr className="[&>th]:px-4 [&>th]:py-2.5 [&>th]:text-left [&>th]:font-medium">
              <th>Month</th>
              <th className="!text-right">Income</th>
              <th className="!text-right">Expenses</th>
              <th className="!text-right">Net</th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {(s?.by_month ?? []).map((m) => (
              <tr key={m.month} className="[&>td]:px-4 [&>td]:py-2">
                <td>{monthLabel(m.month)}</td>
                <td className="text-right tabular-nums">{money(m.income)}</td>
                <td className="text-right tabular-nums">{money(m.expenses)}</td>
                <td className={cn("text-right font-medium tabular-nums", m.net < 0 && "text-red-600")}>{money(m.net)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
      <p className="text-muted-foreground text-xs">Income is cash, UPI and other payments recorded against treatments. Payments made from a patient&apos;s advance were counted when the advance was paid.</p>
    </div>
  );
}

function Breakdown({ title, rows }) {
  const max = Math.max(1, ...rows.map((r) => r.amount));
  return (
    <section className="bg-card rounded-2xl border p-5 shadow-xs">
      <h3 className="mb-3 font-semibold">{title}</h3>
      {!rows.length ? (
        <p className="text-muted-foreground text-sm">Nothing yet</p>
      ) : (
        <ul className="space-y-3">
          {rows.map((r) => (
            <li key={r.key} className="space-y-1">
              <div className="flex items-baseline justify-between gap-2 text-sm">
                <span className="truncate capitalize">{r.label}</span>
                <span className="font-medium tabular-nums">{money(r.amount)}</span>
              </div>
              <div className="bg-muted h-1.5 rounded-full">
                <div className="h-full rounded-full" style={{ width: `${(r.amount / max) * 100}%`, background: r.color }} />
              </div>
              {r.sub && <p className="text-muted-foreground text-xs">{r.sub}</p>}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
