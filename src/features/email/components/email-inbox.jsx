"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { AlertTriangle, ChevronLeft, ChevronRight, Inbox, Mail, PenSquare, RefreshCw, Search, Send, Settings2, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { NONE, SimpleSelect, timeAgo } from "@/features/leads/components/shared";
import { useMyAccess } from "@/hooks/use-leads-module";
import { useEmailAccounts, useEmailMessages, useSyncEmail } from "@/hooks/use-email";
import { cn } from "@/lib/utils";
import EmailComposeDialog from "./email-compose-dialog";
import EmailThread from "./email-thread";

const FOLDERS = [
  { key: "inbox", label: "Inbox", icon: Inbox },
  { key: "sent", label: "Sent", icon: Send },
  { key: "failed", label: "Failed", icon: AlertTriangle },
  { key: "trash", label: "Trash", icon: Trash2 },
];
const LIMIT = 30;

function useDebounced(value, ms = 300) {
  const [v, setV] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setV(value), ms);
    return () => clearTimeout(t);
  }, [value, ms]);
  return v;
}

// The shared mailbox: folders, the message list and the open thread.
export default function EmailInbox() {
  const params = useSearchParams();
  const [folder, setFolder] = useState("inbox");
  const [accountId, setAccountId] = useState(null);
  const [unreadOnly, setUnreadOnly] = useState(false);
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [selectedId, setSelectedId] = useState(params.get("m"));
  const [composing, setComposing] = useState(false);
  const q = useDebounced(search);
  const { can } = useMyAccess();
  const { data: accounts, isLoading: accountsLoading } = useEmailAccounts();
  const sync = useSyncEmail();
  const { data: res, isLoading, isError, error } = useEmailMessages({
    folder,
    account_id: accountId ?? undefined,
    unread: folder === "inbox" && unreadOnly ? "true" : undefined,
    q: q || undefined,
    page,
    limit: LIMIT,
  });
  const messages = res?.data ?? [];
  const meta = res?.meta;
  const counts = meta?.counts ?? {};
  const pages = Math.max(1, Math.ceil((meta?.total ?? 0) / LIMIT));
  const noAccount = !accountsLoading && accounts && !accounts.length;

  useEffect(() => setPage(1), [folder, accountId, unreadOnly, q]);

  const badge = (key) => (key === "inbox" ? counts.unread : key === "failed" ? counts.failed : 0);

  return (
    <div className="flex h-[calc(100svh-7.5rem)] min-h-[32rem] flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-3xl font-bold tracking-tight">Email</h2>
          <p className="text-muted-foreground text-sm">
            {meta ? `${counts.unread ?? 0} unread${counts.queued ? ` · ${counts.queued} sending` : ""}` : "Email with leads and patients"}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" onClick={() => sync.mutate(accountId)} disabled={sync.isLoading || noAccount}>
            <RefreshCw className={cn("size-4", sync.isLoading && "animate-spin")} /> Check mail
          </Button>
          <Button onClick={() => setComposing(true)} disabled={noAccount}>
            <PenSquare className="size-4" /> New email
          </Button>
        </div>
      </div>

      {noAccount && (
        <div className="bg-card flex flex-wrap items-center justify-between gap-3 rounded-2xl border px-4 py-3 text-sm">
          <span>No email account is connected yet.</span>
          {can("email.manage") && (
            <Button size="sm" variant="outline" asChild>
              <Link href="/settings/email">
                <Settings2 className="size-4" /> Connect email
              </Link>
            </Button>
          )}
        </div>
      )}
      {isError && <p className="text-destructive text-sm">{error?.message ?? "Couldn't load email."}</p>}

      <div className="grid min-h-0 flex-1 grid-cols-1 gap-4 md:grid-cols-[380px_1fr]">
        <div className={cn("bg-card flex min-h-0 flex-col gap-2 rounded-2xl border p-2 shadow-xs", selectedId && "hidden md:flex")}>
          <div className="flex flex-wrap gap-1 px-1 pt-1">
            {FOLDERS.map((f) => (
              <button
                key={f.key}
                type="button"
                onClick={() => setFolder(f.key)}
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium transition-colors",
                  folder === f.key ? "border-primary bg-primary/10 text-primary" : "text-muted-foreground hover:text-foreground",
                )}
              >
                <f.icon className="size-3" /> {f.label}
                {badge(f.key) > 0 && <span className="bg-primary text-primary-foreground rounded-full px-1.5 text-[10px] tabular-nums">{badge(f.key)}</span>}
              </button>
            ))}
          </div>
          <div className="flex gap-2 px-1">
            <div className="relative flex-1">
              <Search className="text-muted-foreground absolute top-1/2 left-3 size-4 -translate-y-1/2" />
              <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search email" className="pl-9" />
            </div>
            {accounts?.length > 1 && (
              <SimpleSelect
                className="w-40"
                value={accountId}
                onChange={setAccountId}
                emptyValue={NONE}
                emptyLabel="All accounts"
                options={accounts.map((a) => ({ value: a.id, label: a.email_address }))}
              />
            )}
          </div>
          {folder === "inbox" && (
            <label className="text-muted-foreground flex items-center gap-2 px-2 text-xs">
              <input type="checkbox" checked={unreadOnly} onChange={(e) => setUnreadOnly(e.target.checked)} /> Unread only
            </label>
          )}
          <ul className="min-h-0 flex-1 divide-y overflow-y-auto">
            {isLoading ? (
              <li className="text-muted-foreground p-6 text-center text-sm">Loading…</li>
            ) : !messages.length ? (
              <li className="text-muted-foreground p-10 text-center text-sm">
                <Mail className="mx-auto mb-2 size-8 opacity-40" />
                {q ? "No email matches your search" : `Nothing in ${FOLDERS.find((f) => f.key === folder)?.label}`}
              </li>
            ) : (
              messages.map((m) => <MessageRow key={m.id} m={m} active={m.id === selectedId} onClick={() => setSelectedId(m.id)} />)
            )}
          </ul>
          {pages > 1 && (
            <div className="text-muted-foreground flex items-center justify-between px-2 pb-1 text-xs">
              <Button size="icon" variant="ghost" className="size-7" disabled={page <= 1} onClick={() => setPage((p) => p - 1)} aria-label="Previous page">
                <ChevronLeft className="size-4" />
              </Button>
              Page {page} of {pages}
              <Button size="icon" variant="ghost" className="size-7" disabled={page >= pages} onClick={() => setPage((p) => p + 1)} aria-label="Next page">
                <ChevronRight className="size-4" />
              </Button>
            </div>
          )}
        </div>

        <div className={cn("bg-card flex min-h-0 flex-col rounded-2xl border shadow-xs", !selectedId && "hidden md:flex")}>
          {!selectedId ? (
            <div className="text-muted-foreground flex h-full flex-col items-center justify-center gap-2 text-sm">
              <Mail className="size-8 opacity-40" /> Select an email to read it
            </div>
          ) : (
            <>
              <button type="button" className="text-muted-foreground flex items-center gap-1 border-b px-3 py-2 text-sm md:hidden" onClick={() => setSelectedId(null)}>
                <ChevronLeft className="size-4" /> Back
              </button>
              <EmailThread key={selectedId} id={selectedId} onClosed={() => setSelectedId(null)} />
            </>
          )}
        </div>
      </div>

      <EmailComposeDialog open={composing} onOpenChange={setComposing} onSent={(m) => m && (setFolder("sent"), setSelectedId(m.id))} />
    </div>
  );
}

function MessageRow({ m, active, onClick }) {
  const inbound = m.direction === "inbound";
  const unread = inbound && !m.is_read;
  const who = inbound ? m.from_name || m.from_address : `To: ${m.to_addresses?.join(", ")}`;
  const contact = m.lead_name ?? m.patient_name;
  return (
    <li>
      <button
        type="button"
        onClick={onClick}
        className={cn("hover:bg-muted/50 w-full space-y-0.5 rounded-lg px-3 py-2.5 text-left transition-colors", active && "bg-primary/10 hover:bg-primary/10")}
      >
        <div className="flex items-center justify-between gap-2">
          <span className={cn("truncate text-sm", unread ? "font-semibold" : "text-foreground/90")}>
            {unread && <span className="bg-primary mr-1.5 inline-block size-2 rounded-full align-middle" />}
            {who}
          </span>
          <span className="text-muted-foreground shrink-0 text-[11px]">{timeAgo(m.at)}</span>
        </div>
        <p className={cn("truncate text-sm", unread ? "font-medium" : "text-muted-foreground")}>{m.subject || "(no subject)"}</p>
        <p className="text-muted-foreground truncate text-xs">{m.snippet}</p>
        <div className="flex flex-wrap gap-1 pt-0.5">
          {contact && <span className="bg-muted rounded px-1.5 py-0.5 text-[10.5px]">{m.lead_name ? "Lead" : "Patient"} · {contact}</span>}
          {m.status === "queued" && <span className="rounded bg-sky-500/10 px-1.5 py-0.5 text-[10.5px] text-sky-700 dark:text-sky-300">Sending</span>}
          {m.status === "failed" && <span className="bg-destructive/10 text-destructive rounded px-1.5 py-0.5 text-[10.5px]">Failed</span>}
          {m.campaign_id && <span className="bg-muted rounded px-1.5 py-0.5 text-[10.5px]">Campaign</span>}
        </div>
      </button>
    </li>
  );
}
