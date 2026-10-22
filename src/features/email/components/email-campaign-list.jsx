"use client";
import { useState } from "react";
import Link from "next/link";
import { Loader2, Megaphone, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { formatDateTime } from "@/features/leads/components/shared";
import { useEmailCampaigns } from "@/hooks/use-email";
import { cn } from "@/lib/utils";
import EmailCampaignBuilder from "./email-campaign-builder";

const STATUS_STYLE = {
  draft: "bg-muted text-muted-foreground",
  scheduled: "border-violet-500/30 bg-violet-500/10 text-violet-700 dark:text-violet-300",
  sending: "border-sky-500/30 bg-sky-500/10 text-sky-700 dark:text-sky-300",
  sent: "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300",
  cancelled: "border-red-500/30 bg-red-500/10 text-red-700 dark:text-red-300",
};
export const AUDIENCE_LABEL = { leads: "Leads", patients: "Patients", upload: "Uploaded list" };

export function EmailCampaignStatus({ status }) {
  return (
    <span className={cn("inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-xs font-medium capitalize", STATUS_STYLE[status])}>
      {status === "sending" && <Loader2 className="size-3 animate-spin" />}
      {status}
    </span>
  );
}

export default function EmailCampaignList() {
  const [creating, setCreating] = useState(false);
  const { data: campaigns = [], isLoading } = useEmailCampaigns();

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-3xl font-bold tracking-tight">Email campaigns</h2>
          <p className="text-muted-foreground text-sm">Send one template to many leads or patients, now or at a set time.</p>
        </div>
        <Button onClick={() => setCreating(true)}>
          <Plus className="size-4" /> New campaign
        </Button>
      </div>

      <div className="bg-card overflow-hidden rounded-2xl border shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-muted/50 text-muted-foreground text-xs">
              <tr className="[&>th]:px-3 [&>th]:py-2.5 [&>th]:text-left [&>th]:font-medium [&>th]:whitespace-nowrap">
                <th>Campaign</th>
                <th>Audience</th>
                <th>Status</th>
                <th className="!text-right">Recipients</th>
                <th className="!text-right">Sent</th>
                <th className="!text-right">Failed</th>
                <th>When</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {isLoading ? (
                <tr>
                  <td colSpan={7} className="text-muted-foreground p-8 text-center">
                    Loading…
                  </td>
                </tr>
              ) : !campaigns.length ? (
                <tr>
                  <td colSpan={7} className="text-muted-foreground p-10 text-center">
                    <Megaphone className="mx-auto mb-2 size-8 opacity-40" />
                    No email campaigns yet
                  </td>
                </tr>
              ) : (
                campaigns.map((c) => (
                  <tr key={c.id} className="hover:bg-muted/40 [&>td]:px-3 [&>td]:py-2.5 [&>td]:whitespace-nowrap">
                    <td>
                      <Link href={`/email/campaigns/${c.id}`} className="font-medium hover:underline">
                        {c.name}
                      </Link>
                      <p className="text-muted-foreground text-xs">{c.template_name}</p>
                    </td>
                    <td className="text-muted-foreground text-xs">{AUDIENCE_LABEL[c.audience_type]}</td>
                    <td>
                      <EmailCampaignStatus status={c.status} />
                    </td>
                    <td className="text-right tabular-nums">{c.total || "—"}</td>
                    <td className="text-right tabular-nums">{c.sent}</td>
                    <td className={cn("text-right tabular-nums", c.failed > 0 && "text-destructive")}>{c.failed}</td>
                    <td className="text-muted-foreground text-xs">
                      {c.status === "scheduled" ? `Scheduled ${formatDateTime(c.scheduled_at)}` : c.sent_at ? `Sent ${formatDateTime(c.sent_at)}` : `Created ${formatDateTime(c.created_at)}`}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      <Dialog open={creating} onOpenChange={setCreating}>
        <DialogContent className="sm:max-w-3xl">
          <DialogHeader>
            <DialogTitle>New email campaign</DialogTitle>
            <DialogDescription>Saved as a draft. Check it on the next page, then send it or schedule it.</DialogDescription>
          </DialogHeader>
          <EmailCampaignBuilder onDone={() => setCreating(false)} />
        </DialogContent>
      </Dialog>
    </div>
  );
}
