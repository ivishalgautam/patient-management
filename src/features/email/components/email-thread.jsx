"use client";
import { useState } from "react";
import Link from "next/link";
import { AlertTriangle, Clock, Inbox, Loader2, MailOpen, Reply, ReplyAll, RotateCcw, Send, Trash2, Undo2, User } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { formatDateTime } from "@/features/leads/components/shared";
import { useDeleteEmail, useEmailMessage, useMarkEmailRead, useMoveEmail, useReplyToEmail, useRetryEmail } from "@/hooks/use-email";
import { cn } from "@/lib/utils";

const sender = (m) => (m.from_name ? `${m.from_name} <${m.from_address}>` : m.from_address);

// One email and the rest of its thread, with reply and folder actions.
export default function EmailThread({ id, onClosed }) {
  const { data: m, isLoading } = useEmailMessage(id);
  const [replying, setReplying] = useState(null); // null | "reply" | "all"
  const [body, setBody] = useState("");
  const reply = useReplyToEmail({
    onSuccess: () => {
      setReplying(null);
      setBody("");
    },
  });
  const move = useMoveEmail({ onSuccess: (res) => res?.data?.folder === "trash" && onClosed?.() });
  const markRead = useMarkEmailRead();
  const retry = useRetryEmail();
  const remove = useDeleteEmail({ onSuccess: () => onClosed?.() });

  if (isLoading || !m) return <div className="text-muted-foreground p-6 text-sm">Loading…</div>;
  const trashed = m.folder === "trash";

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="space-y-2 border-b p-4">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <h3 className="min-w-0 text-lg leading-snug font-semibold break-words">{m.subject || "(no subject)"}</h3>
          <div className="flex flex-wrap gap-1">
            {!trashed && (
              <>
                <Button size="sm" variant="outline" onClick={() => setReplying("reply")}>
                  <Reply className="size-3.5" /> Reply
                </Button>
                {m.direction === "inbound" && (m.to_addresses?.length > 1 || m.cc_addresses?.length > 0) && (
                  <Button size="sm" variant="outline" onClick={() => setReplying("all")}>
                    <ReplyAll className="size-3.5" /> Reply all
                  </Button>
                )}
                {m.direction === "inbound" && (
                  <Button
                    size="sm"
                    variant="ghost"
                    aria-label="Mark unread"
                    onClick={() => {
                      markRead.mutate({ id: m.id, is_read: false });
                      onClosed?.();
                    }}
                  >
                    <MailOpen className="size-3.5" />
                  </Button>
                )}
              </>
            )}
            {trashed ? (
              <>
                <Button size="sm" variant="outline" onClick={() => move.mutate({ id: m.id, folder: "restore" })}>
                  <Undo2 className="size-3.5" /> Restore
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  className="text-destructive"
                  onClick={() => window.confirm("Delete this email for good?") && remove.mutate(m.id)}
                >
                  <Trash2 className="size-3.5" /> Delete
                </Button>
              </>
            ) : (
              <Button size="sm" variant="ghost" aria-label="Move to Trash" onClick={() => move.mutate({ id: m.id, folder: "trash" })}>
                <Trash2 className="size-3.5" />
              </Button>
            )}
          </div>
        </div>
        <p className="text-muted-foreground flex flex-wrap items-center gap-x-3 gap-y-1 text-xs">
          {m.account_email && (
            <span className="inline-flex items-center gap-1">
              <Inbox className="size-3" /> {m.account_email}
            </span>
          )}
          {m.lead_id && (
            <Link href={`/leads/${m.lead_id}`} className="hover:text-foreground inline-flex items-center gap-1 underline-offset-4 hover:underline">
              <User className="size-3" /> Lead: {m.lead_name ?? "open"}
            </Link>
          )}
          {m.patient_id && (
            <Link href={`/patients/${m.patient_id}`} className="hover:text-foreground inline-flex items-center gap-1 underline-offset-4 hover:underline">
              <User className="size-3" /> Patient: {m.patient_name ?? "open"}
            </Link>
          )}
        </p>
      </div>

      <div className="min-h-0 flex-1 space-y-3 overflow-y-auto p-4">
        {(m.thread?.length ? m.thread : [m]).map((t) => (
          <ThreadItem key={t.id} item={t} active={t.id === m.id} onRetry={() => retry.mutate(t.id)} retrying={retry.isLoading} />
        ))}
      </div>

      {replying && (
        <form
          className="space-y-2 border-t p-3"
          onSubmit={(e) => {
            e.preventDefault();
            reply.mutate({ id: m.id, body_text: body, reply_all: replying === "all" });
          }}
        >
          <Textarea autoFocus rows={5} value={body} onChange={(e) => setBody(e.target.value)} placeholder={`Reply to ${m.direction === "inbound" ? m.from_address : m.to_addresses?.join(", ")}`} />
          <div className="flex justify-end gap-2">
            <Button type="button" variant="ghost" onClick={() => setReplying(null)}>
              Cancel
            </Button>
            <Button type="submit" disabled={!body.trim() || reply.isLoading}>
              {reply.isLoading ? <Loader2 className="size-4 animate-spin" /> : <Send className="size-4" />} Send reply
            </Button>
          </div>
        </form>
      )}
    </div>
  );
}

function ThreadItem({ item: t, active, onRetry, retrying }) {
  const [formatted, setFormatted] = useState(false);
  const outbound = t.direction === "outbound";
  return (
    <article className={cn("rounded-xl border", active ? "bg-card" : "bg-muted/30", outbound && "border-primary/25")}>
      <header className="flex flex-wrap items-start justify-between gap-2 border-b px-3 py-2 text-xs">
        <div className="min-w-0">
          <p className="truncate font-medium">{sender(t)}</p>
          <p className="text-muted-foreground truncate">
            To {t.to_addresses?.join(", ")}
            {t.cc_addresses?.length ? ` · Cc ${t.cc_addresses.join(", ")}` : ""}
          </p>
        </div>
        <div className="flex items-center gap-2">
          {t.status === "queued" && (
            <span className="text-muted-foreground inline-flex items-center gap-1">
              <Clock className="size-3" /> Sending…
            </span>
          )}
          {t.status === "failed" && (
            <Button size="sm" variant="outline" className="h-6 px-2 text-xs" disabled={retrying} onClick={onRetry}>
              <RotateCcw className="size-3" /> Retry
            </Button>
          )}
          <span className="text-muted-foreground whitespace-nowrap">{formatDateTime(t.at)}</span>
        </div>
      </header>
      {t.status === "failed" && t.error_message && (
        <p className="text-destructive flex items-start gap-1.5 px-3 pt-2 text-xs">
          <AlertTriangle className="mt-0.5 size-3 shrink-0" /> {t.error_message}
        </p>
      )}
      <div className="p-3">
        {formatted && t.body_html ? (
          // Sandboxed with no scripts or same-origin access: incoming HTML can't run code.
          <iframe title="Email" sandbox="allow-popups allow-popups-to-escape-sandbox" srcDoc={t.body_html} className="h-[28rem] w-full rounded-lg border bg-white" />
        ) : (
          <p className="text-sm break-words whitespace-pre-wrap">{t.body_text || "(no text)"}</p>
        )}
        {t.body_html && (
          <button type="button" className="text-muted-foreground hover:text-foreground mt-2 text-xs underline-offset-4 hover:underline" onClick={() => setFormatted((f) => !f)}>
            {formatted ? "Show plain text" : "Show formatted"}
          </button>
        )}
      </div>
    </article>
  );
}
