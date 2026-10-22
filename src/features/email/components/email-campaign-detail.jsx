"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  CalendarClock,
  Eye,
  Loader2,
  Send,
  Trash2,
  Upload,
  Users,
  XCircle,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { formatDateTime } from "@/features/leads/components/shared";
import {
  useCancelCampaign,
  useDeleteEmailCampaign,
  useEmailCampaign,
  useEmailRecipients,
  useScheduleCampaign,
  useSendCampaignNow,
  useUploadEmailRecipients,
} from "@/hooks/use-email";
import {
  previewEmailAudience,
  previewEmailTemplate,
} from "@/services/email-service";
import { cn } from "@/lib/utils";
import { AUDIENCE_LABEL, EmailCampaignStatus } from "./email-campaign-list";
import { parseRecipients } from "./email-campaign-builder";
import { EmailPreviewFrame } from "./email-template-list";
import { DateTimePickerForm } from "@/components/ui/date-time-picker";

const RECIPIENT_FILTERS = [null, "pending", "sent", "failed", "skipped"];
const RECIPIENT_STYLE = {
  pending: "text-muted-foreground",
  sent: "text-emerald-700 dark:text-emerald-300",
  failed: "text-destructive",
  skipped: "text-muted-foreground line-through",
};

// One campaign: progress, actions, and who it went to.
export default function EmailCampaignDetail({ id }) {
  const router = useRouter();
  const { data: c, isLoading } = useEmailCampaign(id);
  const [filter, setFilter] = useState(null);
  const [scheduling, setScheduling] = useState(false);
  const [at, setAt] = useState(null);
  const [preview, setPreview] = useState(null);
  const [audience, setAudience] = useState(null);
  const [list, setList] = useState("");
  const sendNow = useSendCampaignNow();
  const schedule = useScheduleCampaign({
    onSuccess: () => setScheduling(false),
  });
  const cancel = useCancelCampaign();
  const remove = useDeleteEmailCampaign({
    onSuccess: () => router.push("/email/campaigns"),
  });
  const upload = useUploadEmailRecipients({ onSuccess: () => setList("") });
  const { data: recipients = [] } = useEmailRecipients(
    id,
    { status: filter ?? undefined },
    c?.status === "sending",
  );
  const editable = c?.status === "draft";

  // A draft for leads or patients has no recipients yet: show who it would reach.
  useEffect(() => {
    if (
      !c ||
      c.audience_type === "upload" ||
      !["draft", "scheduled"].includes(c.status)
    )
      return setAudience(null);
    previewEmailAudience({
      audience_type: c.audience_type,
      audience: c.audience ?? {},
    })
      .then((res) => setAudience(res.data))
      .catch(() => setAudience(null));
  }, [c?.id, c?.status, c?.audience_type]); // eslint-disable-line react-hooks/exhaustive-deps

  if (isLoading || !c)
    return <p className="text-muted-foreground text-sm">Loading…</p>;

  const reach =
    c.audience_type === "upload" || c.total ? c.total : audience?.count;
  const done = c.sent + c.failed;
  const progress = c.total ? Math.round((done / c.total) * 100) : 0;
  const parsed = parseRecipients(list);

  const openPreview = async () => {
    setPreview({ loading: true });
    try {
      const res = await previewEmailTemplate(c.template_id);
      setPreview(res.data);
    } catch {
      setPreview(null);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-start gap-2">
          <Button size="icon" variant="ghost" asChild>
            <Link href="/email/campaigns" aria-label="Back to campaigns">
              <ArrowLeft className="size-4" />
            </Link>
          </Button>
          <div>
            <h2 className="flex flex-wrap items-center gap-2 text-2xl font-bold tracking-tight">
              {c.name} <EmailCampaignStatus status={c.status} />
            </h2>
            <p className="text-muted-foreground text-sm">
              {c.template_name} · {AUDIENCE_LABEL[c.audience_type]} · from{" "}
              {c.account_email ?? "the default account"}
              {c.status === "scheduled" &&
                ` · sends ${formatDateTime(c.scheduled_at)}`}
            </p>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" onClick={openPreview}>
            <Eye className="size-4" /> Preview
          </Button>
          {["draft", "scheduled"].includes(c.status) && (
            <>
              <Button variant="outline" onClick={() => setScheduling(true)}>
                <CalendarClock className="size-4" />{" "}
                {c.status === "scheduled" ? "Change time" : "Schedule"}
              </Button>
              <Button
                disabled={sendNow.isLoading || !reach}
                onClick={() =>
                  window.confirm(
                    `Send "${c.name}" to ${reach ?? 0} recipient(s) now?`,
                  ) && sendNow.mutate(c.id)
                }
              >
                {sendNow.isLoading ? (
                  <Loader2 className="size-4 animate-spin" />
                ) : (
                  <Send className="size-4" />
                )}{" "}
                Send now
              </Button>
            </>
          )}
          {["scheduled", "sending"].includes(c.status) && (
            <Button
              variant="outline"
              className="text-destructive"
              disabled={cancel.isLoading}
              onClick={() =>
                window.confirm(
                  "Stop this campaign? Emails already sent stay sent.",
                ) && cancel.mutate(c.id)
              }
            >
              <XCircle className="size-4" /> Cancel
            </Button>
          )}
          {c.status !== "sending" && (
            <Button
              variant="ghost"
              size="icon"
              className="hover:text-destructive"
              aria-label="Delete campaign"
              onClick={() =>
                window.confirm(`Delete "${c.name}"?`) && remove.mutate(c.id)
              }
            >
              <Trash2 className="size-4" />
            </Button>
          )}
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-4">
        <Stat label="Recipients" value={reach ?? "—"} />
        <Stat label="Sent" value={c.sent} />
        <Stat
          label="Failed"
          value={c.failed}
          tone={c.failed ? "text-destructive" : undefined}
        />
        <Stat label="Waiting" value={c.pending} />
      </div>
      {c.status === "sending" && (
        <div className="bg-muted h-2 overflow-hidden rounded-full">
          <div
            className="bg-primary h-full transition-all"
            style={{ width: `${progress}%` }}
          />
        </div>
      )}

      {editable && c.audience_type === "upload" && (
        <section className="bg-card space-y-2 rounded-2xl border p-4 shadow-xs">
          <p className="text-sm font-medium">Add recipients</p>
          <Textarea
            rows={4}
            value={list}
            onChange={(e) => setList(e.target.value)}
            placeholder={"asha@example.com, Asha Patel"}
            className="font-mono text-xs"
          />
          <div className="flex justify-end gap-2">
            <Button
              size="sm"
              variant="outline"
              disabled={!parsed.length || upload.isLoading}
              onClick={() => upload.mutate({ id: c.id, recipients: parsed })}
            >
              <Upload className="size-3.5" /> Add {parsed.length || ""}
            </Button>
            <Button
              size="sm"
              variant="outline"
              disabled={!parsed.length || upload.isLoading}
              onClick={() =>
                window.confirm(
                  "Replace the whole list with these addresses?",
                ) &&
                upload.mutate({ id: c.id, recipients: parsed, replace: true })
              }
            >
              Replace list
            </Button>
          </div>
        </section>
      )}

      <section className="bg-card overflow-hidden rounded-2xl border shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b p-3">
          <p className="flex items-center gap-1.5 text-sm font-medium">
            <Users className="size-4" /> Recipients
          </p>
          {!!c.total && (
            <div className="flex flex-wrap gap-1">
              {RECIPIENT_FILTERS.map((s) => (
                <button
                  key={s ?? "all"}
                  type="button"
                  onClick={() => setFilter(s)}
                  className={cn(
                    "rounded-full border px-3 py-1 text-xs font-medium capitalize transition-colors",
                    filter === s
                      ? "border-primary bg-primary/10 text-primary"
                      : "text-muted-foreground hover:text-foreground",
                  )}
                >
                  {s ?? "All"}
                </button>
              ))}
            </div>
          )}
        </div>
        {!c.total && audience ? (
          <div className="space-y-2 p-4 text-sm">
            <p className="text-muted-foreground">
              The list is taken when the campaign starts. Right now it reaches{" "}
              <span className="text-foreground font-semibold">
                {audience.count}
              </span>{" "}
              people, for example:
            </p>
            <ul className="text-muted-foreground space-y-0.5 text-xs">
              {audience.sample.map((s) => (
                <li key={s.email}>
                  {s.name ? `${s.name} · ` : ""}
                  {s.email}
                </li>
              ))}
            </ul>
          </div>
        ) : !recipients.length ? (
          <p className="text-muted-foreground p-8 text-center text-sm">
            No recipients{filter ? ` ${filter}` : ""}
          </p>
        ) : (
          <div className="max-h-[28rem] overflow-y-auto">
            <table className="w-full text-sm">
              <tbody className="divide-y">
                {recipients.map((r) => (
                  <tr key={r.id} className="[&>td]:px-3 [&>td]:py-2">
                    <td>
                      <p className="font-medium">
                        {r.lead_name ?? r.patient_name ?? r.fullname ?? "—"}
                      </p>
                      <p className="text-muted-foreground text-xs">
                        {r.email_address}
                      </p>
                    </td>
                    <td
                      className={cn(
                        "text-xs capitalize",
                        RECIPIENT_STYLE[r.status],
                      )}
                    >
                      {r.status}
                    </td>
                    <td
                      className="text-destructive max-w-xs truncate text-xs"
                      title={r.error_message ?? ""}
                    >
                      {r.error_message}
                    </td>
                    <td className="text-right">
                      {r.lead_id && (
                        <Link
                          href={`/leads/${r.lead_id}`}
                          className="text-muted-foreground text-xs hover:underline"
                        >
                          Lead
                        </Link>
                      )}
                      {r.patient_id && (
                        <Link
                          href={`/patients/${r.patient_id}`}
                          className="text-muted-foreground text-xs hover:underline"
                        >
                          Patient
                        </Link>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <Dialog open={scheduling} onOpenChange={setScheduling}>
        <DialogContent className="sm:max-w-sm">
          <DialogHeader>
            <DialogTitle>Schedule campaign</DialogTitle>
            <DialogDescription>
              It starts sending at this time.
            </DialogDescription>
          </DialogHeader>
          <form
            className="space-y-3"
            onSubmit={(e) => {
              e.preventDefault();
              schedule.mutate({
                id: c.id,
                scheduled_at: new Date(at).toISOString(),
              });
            }}
          >
            <DateTimePickerForm value={at} onChange={setAt} />
            <Button
              type="submit"
              className="w-full"
              disabled={!at || schedule.isLoading}
            >
              {schedule.isLoading && (
                <Loader2 className="size-4 animate-spin" />
              )}{" "}
              Schedule
            </Button>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={!!preview} onOpenChange={(o) => !o && setPreview(null)}>
        <DialogContent className="sm:max-w-3xl">
          <DialogHeader>
            <DialogTitle>{c.template_name}</DialogTitle>
            <DialogDescription>
              {preview?.subject
                ? `Subject: ${preview.subject}`
                : "Filled with sample values"}
            </DialogDescription>
          </DialogHeader>
          {preview?.loading ? (
            <p className="text-muted-foreground text-sm">Loading…</p>
          ) : (
            <EmailPreviewFrame html={preview?.html} />
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}

function Stat({ label, value, tone }) {
  return (
    <div className="bg-card rounded-2xl border p-4 shadow-xs">
      <p className="text-muted-foreground text-xs">{label}</p>
      <p className={cn("text-2xl font-semibold tabular-nums", tone)}>{value}</p>
    </div>
  );
}
