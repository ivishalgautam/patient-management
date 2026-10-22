"use client";
import { useState } from "react";
import Link from "next/link";
import { ArrowDownLeft, ArrowUpRight, Mail, PenSquare } from "lucide-react";
import { Button } from "@/components/ui/button";
import { timeAgo } from "@/features/leads/components/shared";
import { useEmailAccounts, useEmailMessages } from "@/hooks/use-email";
import { cn } from "@/lib/utils";
import EmailComposeDialog from "./email-compose-dialog";
import EmailThread from "./email-thread";

// Email tab on the lead page: every email to or from this lead, the open
// thread, and a composer addressed to the lead.
export default function LeadEmailPanel({ lead }) {
  const [composing, setComposing] = useState(false);
  const [openId, setOpenId] = useState(null);
  const { data: accounts } = useEmailAccounts();
  const { data: res, isLoading, isError, error } = useEmailMessages({ lead_id: lead.id, limit: 50 });
  const messages = (res?.data ?? []).filter((m) => m.folder !== "trash");
  const noAccount = accounts && !accounts.length;

  if (!lead.email) return <Empty>Add an email address to this lead to email them.</Empty>;
  if (noAccount)
    return (
      <Empty>
        No email account is connected.{" "}
        <Link href="/settings/email" className="underline underline-offset-4">
          Connect email
        </Link>
      </Empty>
    );
  if (isError) return <Empty>{error?.message ?? "Couldn't load email."}</Empty>;

  return (
    <div className="bg-card overflow-hidden rounded-2xl border shadow-xs">
      <div className="flex items-center justify-between gap-2 border-b p-3">
        <p className="text-muted-foreground truncate text-sm">{lead.email}</p>
        <Button size="sm" onClick={() => setComposing(true)}>
          <PenSquare className="size-3.5" /> New email
        </Button>
      </div>
      {openId ? (
        <div className="flex h-[36rem] flex-col">
          <button type="button" className="text-muted-foreground hover:text-foreground border-b px-3 py-2 text-left text-sm" onClick={() => setOpenId(null)}>
            ← All emails
          </button>
          <EmailThread key={openId} id={openId} onClosed={() => setOpenId(null)} />
        </div>
      ) : isLoading ? (
        <p className="text-muted-foreground p-6 text-sm">Loading…</p>
      ) : !messages.length ? (
        <p className="text-muted-foreground p-10 text-center text-sm">
          <Mail className="mx-auto mb-2 size-8 opacity-40" />
          No emails with this lead yet
        </p>
      ) : (
        <ul className="divide-y">
          {messages.map((m) => {
            const inbound = m.direction === "inbound";
            return (
              <li key={m.id}>
                <button type="button" onClick={() => setOpenId(m.id)} className="hover:bg-muted/50 flex w-full items-start gap-3 px-3 py-2.5 text-left">
                  {inbound ? <ArrowDownLeft className="mt-0.5 size-4 text-sky-600" /> : <ArrowUpRight className="text-primary mt-0.5 size-4" />}
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <p className={cn("truncate text-sm", inbound && !m.is_read && "font-semibold")}>{m.subject || "(no subject)"}</p>
                      <span className="text-muted-foreground shrink-0 text-[11px]">{timeAgo(m.at)}</span>
                    </div>
                    <p className="text-muted-foreground truncate text-xs">{m.snippet}</p>
                    {m.status === "failed" && <p className="text-destructive text-xs">Failed to send</p>}
                    {m.status === "queued" && <p className="text-muted-foreground text-xs">Sending…</p>}
                  </div>
                </button>
              </li>
            );
          })}
        </ul>
      )}
      <EmailComposeDialog open={composing} onOpenChange={setComposing} to={lead.email} leadId={lead.id} />
    </div>
  );
}

function Empty({ children }) {
  return <div className="bg-card text-muted-foreground rounded-2xl border p-10 text-center text-sm">{children}</div>;
}
