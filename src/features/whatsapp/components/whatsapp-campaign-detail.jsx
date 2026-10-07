"use client";
import { useState } from "react";
import Link from "next/link";
import { ArrowLeft, Play, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useRetryWhatsappCampaign, useStartWhatsappCampaign, useWhatsappCampaign } from "@/hooks/use-whatsapp";
import { formatDateTime } from "@/features/leads/components/shared";
import EntityAvatar from "@/features/leads/components/design-system/entity-avatar";
import { cn } from "@/lib/utils";
import WhatsappPhonePreview from "./whatsapp-phone-preview";
import { CampaignStatus, pct } from "./whatsapp-campaign-list";

const RECIPIENT_FILTERS = ["all", "pending", "sent", "delivered", "read", "replied", "failed"];
const RECIPIENT_STYLE = {
  pending: "bg-muted text-muted-foreground",
  sent: "border-sky-500/30 bg-sky-500/10 text-sky-700 dark:text-sky-300",
  delivered: "border-indigo-500/30 bg-indigo-500/10 text-indigo-700 dark:text-indigo-300",
  read: "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300",
  replied: "border-teal-500/30 bg-teal-500/10 text-teal-700 dark:text-teal-300",
  failed: "border-red-500/30 bg-red-500/10 text-red-700 dark:text-red-300",
};

// Campaign report: funnel stat cards, recipients by status, retry failures.
export default function WhatsappCampaignDetail({ id }) {
  const [filter, setFilter] = useState("all");
  const { data: c, isLoading } = useWhatsappCampaign(id, { status: filter === "all" ? undefined : filter });
  const start = useStartWhatsappCampaign();
  const retry = useRetryWhatsappCampaign();

  if (isLoading) return <p className="text-muted-foreground text-sm">Loading campaign…</p>;
  if (!c) return <p className="text-muted-foreground text-sm">Campaign not found.</p>;

  const sent = c.sent_count;
  const stats = [
    { label: "Recipients", value: c.total_recipients },
    { label: "Sent", value: sent },
    { label: "Delivered", value: c.delivered_count, sub: pct(c.delivered_count, sent) },
    { label: "Read", value: c.read_count, sub: pct(c.read_count, sent) },
    { label: "Replied", value: c.replied_count, sub: pct(c.replied_count, sent) },
    { label: "Limited by Meta", value: c.limited_by_meta_count, tone: c.limited_by_meta_count ? "text-amber-600" : "" },
    { label: "Other failures", value: c.other_failures_count, tone: c.other_failures_count ? "text-destructive" : "" },
  ];
  const failedIds = c.recipients.filter((r) => r.status === "failed").map((r) => r.id);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1">
          <Link href="/whatsapp/campaigns" className="text-muted-foreground hover:text-foreground inline-flex items-center gap-1 text-xs">
            <ArrowLeft className="size-3.5" /> Campaigns
          </Link>
          <div className="flex items-center gap-3">
            <h2 className="text-3xl font-bold tracking-tight">{c.name}</h2>
            <CampaignStatus status={c.status} />
          </div>
          <p className="text-muted-foreground text-sm">
            <span className="font-mono">{c.template_name}</span>
            {c.pipeline_name && ` · ${c.pipeline_name}`} · {c.audience_filter?.status ?? "open"} leads
            {c.started_at && ` · started ${formatDateTime(c.started_at)}`}
          </p>
        </div>
        <div className="flex gap-2">
          {c.status === "DRAFT" && (
            <Button disabled={start.isLoading} onClick={() => window.confirm(`Send to ${c.total_recipients} recipient(s) now?`) && start.mutate(c.id)}>
              <Play className="size-4" /> Start campaign
            </Button>
          )}
          {c.status !== "DRAFT" && c.status !== "SENDING" && c.failed_count > 0 && (
            <Button variant="outline" disabled={retry.isLoading} onClick={() => retry.mutate({ id: c.id })}>
              <RotateCcw className="size-4" /> Retry all failed
            </Button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 xl:grid-cols-7">
        {stats.map((s) => (
          <div key={s.label} className="bg-card rounded-2xl border p-4 shadow-xs">
            <p className="text-muted-foreground text-xs">{s.label}</p>
            <p className={cn("mt-1 text-2xl font-semibold tabular-nums", s.tone)}>{s.value}</p>
            {s.sub && <p className="text-muted-foreground text-xs">{s.sub} of sent</p>}
          </div>
        ))}
      </div>

      <div className="grid gap-5 lg:grid-cols-[1fr_260px]">
        <div className="bg-card overflow-hidden rounded-2xl border shadow-xs">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b p-3">
            <div className="flex flex-wrap gap-1.5">
              {RECIPIENT_FILTERS.map((f) => (
                <button
                  key={f}
                  type="button"
                  onClick={() => setFilter(f)}
                  className={cn(
                    "rounded-full border px-3 py-1 text-xs font-medium capitalize",
                    filter === f ? "border-primary bg-primary/10 text-primary" : "text-muted-foreground hover:text-foreground",
                  )}
                >
                  {f}
                </button>
              ))}
            </div>
            {filter === "failed" && failedIds.length > 0 && c.status !== "SENDING" && (
              <Button size="sm" variant="outline" disabled={retry.isLoading} onClick={() => retry.mutate({ id: c.id, recipient_ids: failedIds })}>
                <RotateCcw className="size-3.5" /> Retry {failedIds.length}
              </Button>
            )}
          </div>
          <div className="max-h-[60vh] overflow-auto">
            <table className="w-full text-sm">
              <thead className="bg-muted/50 text-muted-foreground sticky top-0 text-xs">
                <tr className="[&>th]:px-3 [&>th]:py-2 [&>th]:text-left [&>th]:font-medium">
                  <th>Recipient</th>
                  <th>Status</th>
                  <th>Sent</th>
                  <th>Details</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {!c.recipients.length ? (
                  <tr>
                    <td colSpan={4} className="text-muted-foreground p-8 text-center">
                      No recipients{filter !== "all" && ` with status ${filter}`}
                    </td>
                  </tr>
                ) : (
                  c.recipients.map((r) => (
                    <tr key={r.id} className="[&>td]:px-3 [&>td]:py-2">
                      <td>
                        <div className="flex items-center gap-2.5">
                          <EntityAvatar name={r.name || r.phone} size="sm" />
                          <div className="min-w-0">
                            {r.lead_id ? (
                              <Link href={`/leads/${r.lead_id}`} className="block truncate font-medium hover:underline">
                                {r.name || "Unnamed lead"}
                              </Link>
                            ) : (
                              <p className="truncate font-medium">{r.name || "—"}</p>
                            )}
                            <p className="text-muted-foreground font-mono text-xs">+{r.phone}</p>
                          </div>
                        </div>
                      </td>
                      <td>
                        <span className={cn("rounded-full border px-2 py-0.5 text-xs font-medium capitalize", RECIPIENT_STYLE[r.status])}>{r.status}</span>
                      </td>
                      <td className="text-muted-foreground text-xs whitespace-nowrap">{r.sent_at ? formatDateTime(r.sent_at) : "—"}</td>
                      <td className="text-muted-foreground max-w-64 truncate text-xs" title={r.error_message ?? ""}>
                        {r.error_message ?? ""}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
        <div>
          <p className="text-muted-foreground mb-2 text-center text-xs font-medium">Message</p>
          <WhatsappPhonePreview components={c.template_components ?? []} />
        </div>
      </div>
    </div>
  );
}
