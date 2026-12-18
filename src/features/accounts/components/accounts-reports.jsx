"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Area, AreaChart, CartesianGrid, XAxis, YAxis } from "recharts";
import {
  ChartContainer,
  ChartLegend,
  ChartLegendContent,
  ChartTooltip,
  ChartTooltipContent,
} from "@/components/ui/chart";
import { rupee } from "@/lib/intl";
import { money } from "@/features/accounts/lib";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { cn } from "@/lib/utils";

// Received is the story, so it takes the brand green (chart-1); billed is
// the reference line in blue (chart-2).
const chartConfig = {
  received_amount: {
    label: "Received",
    color: "var(--chart-1)",
  },
  total_amount: {
    label: "Billed",
    color: "var(--chart-2)",
  },
};
const SERIES = ["total_amount", "received_amount"];
const compact = (v) =>
  new Intl.NumberFormat("en-IN", { notation: "compact", maximumFractionDigits: 1 }).format(v);

export default function AccountReports({ data = [], year, isRanged = false }) {
  const d = data[0];
  const yearBilled = Number(d.total_cost ?? 0);
  const yearCollected = Number(d.total_payment_received ?? 0);
  const periodLabel = isRanged ? "Selected dates" : year || "This year";
  const monthOrder = data?.[0]?.graph.map((item) => item.month);

  const sortedGraphData = [...data[0].graph].sort(
    (a, b) => monthOrder.indexOf(a.month) - monthOrder.indexOf(b.month),
  );

  return (
    <div className="space-y-4">
      <div className="grid gap-4 lg:grid-cols-3">
        <Group title="Today">
          <Figure label="Billed" value={d.total_cost_today} href="/clinic-patients?payment_status=today_revenue" />
          <Figure label="Collected" value={d.total_payment_received_today} href="/clinic-patients?payment_status=today_collection" />
          <Rate billed={d.total_cost_today} collected={d.total_payment_received_today} empty="Nothing billed yet today" />
        </Group>
        <Group title="This month">
          <Figure label="Billed" value={d.payment_cost_this_month} href="/clinic-patients?payment_status=month_revenue" />
          <Figure label="Collected" value={d.payment_received_this_month} href="/clinic-patients?payment_status=month_collection" />
          <Rate billed={d.payment_cost_this_month} collected={d.payment_received_this_month} empty="Nothing billed yet this month" />
        </Group>
        <Group title={String(periodLabel)} accent>
          <Figure label="Billed" value={yearBilled} />
          <Figure label="Collected" value={yearCollected} />
          <Rate billed={yearBilled} collected={yearCollected} />
        </Group>
      </div>

      <Link
        href="/clinic-patients?payment_status=pending"
        className="group bg-card hover:border-primary-border flex flex-wrap items-center justify-between gap-3 rounded-2xl border px-5 py-4 shadow-xs transition-colors"
      >
        <div>
          <p className="text-muted-foreground text-sm">Outstanding balance</p>
          <p className="text-2xl font-semibold tracking-tight">{money(d.balance_amount)}</p>
        </div>
        <span className="text-primary inline-flex items-center gap-1 text-sm font-medium">
          Patients with dues
          <ArrowUpRight className="size-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
        </span>
      </Link>

      <Card className="rounded-3xl">
        <CardHeader>
          <CardTitle>Month by month</CardTitle>
          <p className="text-muted-foreground text-sm">
            Billed for treatments against payments received, by month.
          </p>
        </CardHeader>
        <CardContent className="pb-4">
          <ChartContainer config={chartConfig} className="h-[300px] w-full">
            <AreaChart
              accessibilityLayer
              data={sortedGraphData}
              margin={{ top: 8, left: 4, right: 12 }}
            >
              <defs>
                {SERIES.map((key) => (
                  <linearGradient key={key} id={`fill-${key}`} x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor={`var(--color-${key})`} stopOpacity={0.14} />
                    <stop offset="100%" stopColor={`var(--color-${key})`} stopOpacity={0.02} />
                  </linearGradient>
                ))}
              </defs>
              <CartesianGrid vertical={false} stroke="var(--border)" strokeOpacity={0.6} />
              <XAxis
                dataKey="month"
                tickLine={false}
                axisLine={false}
                tickMargin={8}
              />
              <YAxis
                tickFormatter={(v) => `₹${compact(v)}`}
                tickLine={false}
                axisLine={false}
                width={56}
              />
              <ChartTooltip
                cursor={{ stroke: "var(--muted-foreground)", strokeOpacity: 0.4, strokeWidth: 1 }}
                content={
                  <ChartTooltipContent
                    indicator="line"
                    formatter={(value, name) => (
                      <div className="flex w-full items-center justify-between gap-4">
                        <span className="flex items-center gap-2">
                          <span
                            className="h-2.5 w-2.5 shrink-0 rounded-full"
                            style={{ background: `var(--color-${name})` }}
                          />
                          <span className="text-muted-foreground">{chartConfig[name]?.label ?? name}</span>
                        </span>
                        <span className="text-foreground font-medium tabular-nums">{rupee.format(value)}</span>
                      </div>
                    )}
                  />
                }
              />
              <ChartLegend content={<ChartLegendContent />} />
              {SERIES.map((key) => (
                <Area
                  key={key}
                  dataKey={key}
                  type="monotone"
                  fill={`url(#fill-${key})`}
                  stroke={`var(--color-${key})`}
                  strokeWidth={2}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  dot={false}
                  activeDot={{ r: 4, strokeWidth: 2, stroke: "var(--card)" }}
                />
              ))}
            </AreaChart>
          </ChartContainer>
        </CardContent>
      </Card>
    </div>
  );
}

function Group({ title, accent, children }) {
  return (
    <section className={cn("bg-card rounded-3xl border p-5 shadow-xs", accent && "border-primary-border")}>
      <h2 className="text-muted-foreground mb-4 text-xs font-semibold tracking-wider uppercase">{title}</h2>
      <div className="grid grid-cols-2 gap-x-4 gap-y-3">{children}</div>
    </section>
  );
}

// One amount. With href, the whole figure opens the matching patient list.
function Figure({ label, value, href }) {
  const body = (
    <>
      <span className="text-muted-foreground flex items-center gap-1 text-sm">
        {label}
        {href && <ArrowUpRight className="size-3.5 opacity-0 transition-opacity group-hover:opacity-100" aria-hidden />}
      </span>
      <span className="block truncate text-2xl font-semibold tracking-tight">{money(value)}</span>
    </>
  );
  return href ? (
    <Link href={href} className="group hover:bg-muted/50 -m-2 rounded-xl p-2 transition-colors">
      {body}
    </Link>
  ) : (
    <div>{body}</div>
  );
}

// Collected as a share of billed, capped at 100% (patients can pay old bills).
function Rate({ billed, collected, empty = "Nothing billed in this period" }) {
  const b = Number(billed ?? 0);
  const rate = b > 0 ? Math.min(100, Math.round((Number(collected ?? 0) / b) * 100)) : null;
  return (
    <div className="col-span-2 space-y-1.5 pt-1">
      <div className="flex items-baseline justify-between text-xs">
        <span className="text-muted-foreground">{rate == null ? empty : "Collected of billed"}</span>
        {rate != null && <span className="font-semibold tabular-nums">{rate}%</span>}
      </div>
      <div
        className="bg-primary-subtle h-2 overflow-hidden rounded-full"
        role="meter"
        aria-label="Collected of billed"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={rate ?? 0}
      >
        <div className="bg-primary h-full rounded-full" style={{ width: `${rate ?? 0}%` }} />
      </div>
    </div>
  );
}
