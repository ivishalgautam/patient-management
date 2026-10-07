"use client";
import { useState } from "react";
import Link from "next/link";
import { Loader2, Megaphone, Play, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useStartWhatsappCampaign, useWhatsappCampaigns, useWhatsappSettings } from "@/hooks/use-whatsapp";
import { formatDateTime } from "@/features/leads/components/shared";
import { cn } from "@/lib/utils";
import WhatsappCampaignBuilder from "./whatsapp-campaign-builder";

export const CAMPAIGN_STATUS_STYLE = {
  DRAFT: "bg-muted text-muted-foreground",
  SENDING: "border-sky-500/30 bg-sky-500/10 text-sky-700 dark:text-sky-300",
  COMPLETED: "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300",
  FAILED: "border-red-500/30 bg-red-500/10 text-red-700 dark:text-red-300",
};

export const pct = (part, whole) => (whole ? `${Math.round((part / whole) * 100)}%` : "—");

export function CampaignStatus({ status }) {
  return (
    <span className={cn("inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-xs font-medium capitalize", CAMPAIGN_STATUS_STYLE[status])}>
      {status === "SENDING" && <Loader2 className="size-3 animate-spin" />}
      {status.toLowerCase()}
    </span>
  );
}

// Campaign table with delivery funnel columns (BW Task's campaign list).
export default function WhatsappCampaignList() {
  const [creating, setCreating] = useState(false);
  const { data: res, isLoading } = useWhatsappCampaigns();
  const { data: settings } = useWhatsappSettings();
  const start = useStartWhatsappCampaign();
  const campaigns = res?.data ?? [];
  const connected = !!settings?.account;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-3xl font-bold tracking-tight">Campaigns</h2>
          <p className="text-muted-foreground text-sm">Send an approved template to the leads in a pipeline, and track delivery, reads and replies.</p>
        </div>
        <Button disabled={!connected} onClick={() => setCreating(true)}>
          <Plus className="size-4" /> New campaign
        </Button>
      </div>

      <div className="bg-card overflow-hidden rounded-2xl border shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-muted/50 text-muted-foreground text-xs">
              <tr className="[&>th]:px-3 [&>th]:py-2.5 [&>th]:text-left [&>th]:font-medium [&>th]:whitespace-nowrap">
                <th>Campaign</th>
                <th>Status</th>
                <th className="!text-right">Attempted</th>
                <th className="!text-right">Sent</th>
                <th className="!text-right">Delivered</th>
                <th className="!text-right">Read</th>
                <th className="!text-right">Replied</th>
                <th className="!text-right">Limited by Meta</th>
                <th className="!text-right">Other failures</th>
                <th>Created</th>
                <th />
              </tr>
            </thead>
            <tbody className="divide-y">
              {isLoading ? (
                <tr>
                  <td colSpan={11} className="text-muted-foreground p-8 text-center">
                    Loading…
                  </td>
                </tr>
              ) : !campaigns.length ? (
                <tr>
                  <td colSpan={11} className="text-muted-foreground p-10 text-center">
                    <Megaphone className="mx-auto mb-2 size-8 opacity-40" />
                    No campaigns yet
                  </td>
                </tr>
              ) : (
                campaigns.map((c) => {
                  const sent = c.sent_count;
                  return (
                    <tr key={c.id} className="hover:bg-muted/40 [&>td]:px-3 [&>td]:py-2.5 [&>td]:whitespace-nowrap">
                      <td>
                        <Link href={`/whatsapp/campaigns/${c.id}`} className="font-medium hover:underline">
                          {c.name}
                        </Link>
                        <p className="text-muted-foreground font-mono text-xs">{c.template_name}</p>
                      </td>
                      <td>
                        <CampaignStatus status={c.status} />
                      </td>
                      <td className="text-right tabular-nums">{c.total_recipients}</td>
                      <td className="text-right tabular-nums">{sent}</td>
                      <td className="text-right tabular-nums">{pct(c.delivered_count, sent)}</td>
                      <td className="text-right tabular-nums">{pct(c.read_count, sent)}</td>
                      <td className="text-right tabular-nums">{pct(c.replied_count, sent)}</td>
                      <td className={cn("text-right tabular-nums", c.limited_by_meta_count > 0 && "text-amber-600")}>{c.limited_by_meta_count}</td>
                      <td className={cn("text-right tabular-nums", c.other_failures_count > 0 && "text-destructive")}>{c.other_failures_count}</td>
                      <td className="text-muted-foreground text-xs">{formatDateTime(c.created_at)}</td>
                      <td className="text-right">
                        {c.status === "DRAFT" && (
                          <Button
                            size="sm"
                            disabled={start.isLoading}
                            onClick={() => window.confirm(`Send "${c.name}" to ${c.total_recipients} recipient(s) now?`) && start.mutate(c.id)}
                          >
                            <Play className="size-3.5" /> Start
                          </Button>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      <Dialog open={creating} onOpenChange={setCreating}>
        <DialogContent className="sm:max-w-4xl">
          <DialogHeader>
            <DialogTitle>New campaign</DialogTitle>
            <DialogDescription>The campaign is saved as a draft. Review the recipients, then start it.</DialogDescription>
          </DialogHeader>
          <WhatsappCampaignBuilder onDone={() => setCreating(false)} />
        </DialogContent>
      </Dialog>
    </div>
  );
}
