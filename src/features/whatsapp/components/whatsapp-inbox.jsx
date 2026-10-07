"use client";
import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { MessageCircle, Plus, RefreshCw, Search, Settings2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useWhatsappConversations, useWhatsappSettings } from "@/hooks/use-whatsapp";
import { useMyAccess } from "@/hooks/use-leads-module";
import { StagePill } from "@/features/leads/components/shared";
import EntityAvatar from "@/features/leads/components/design-system/entity-avatar";
import { cn } from "@/lib/utils";
import WhatsappConversationList, { displayName } from "./whatsapp-conversation-list";
import WhatsappThread from "./whatsapp-thread";
import WhatsappComposeForm from "./whatsapp-compose-form";
import WhatsappNewConversationDialog from "./whatsapp-new-conversation-dialog";

const FILTERS = [
  { key: "all", label: "All" },
  { key: "unread", label: "Unread" },
  { key: "read", label: "Read" },
];

function useDebounced(value, ms = 300) {
  const [v, setV] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setV(value), ms);
    return () => clearTimeout(t);
  }, [value, ms]);
  return v;
}

// Shared WhatsApp inbox (BW Task's inbox): conversation list on the left,
// thread and composer on the right.
export default function WhatsappInbox() {
  const params = useSearchParams();
  const [filter, setFilter] = useState("all");
  const [search, setSearch] = useState("");
  const q = useDebounced(search);
  const [selectedId, setSelectedId] = useState(params.get("c"));
  const [newOpen, setNewOpen] = useState(false);
  const { data: settings } = useWhatsappSettings();
  const { can } = useMyAccess();
  const { data: res, isLoading, refetch, isRefetching } = useWhatsappConversations({ filter, q: q || undefined });
  const conversations = useMemo(() => res?.data ?? [], [res]);
  const selected = conversations.find((c) => c.id === selectedId) ?? null;
  const connected = !!settings?.account;

  return (
    <div className="flex h-[calc(100svh-7.5rem)] min-h-[32rem] flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-3xl font-bold tracking-tight">WhatsApp</h2>
          <p className="text-muted-foreground text-sm">
            {res?.meta ? `${res.meta.total} conversations · ${res.meta.unread_conversations} unread` : "Conversations with leads and patients"}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button size="icon" variant="outline" onClick={() => refetch()} disabled={isRefetching} aria-label="Refresh">
            <RefreshCw className={cn("size-4", isRefetching && "animate-spin")} />
          </Button>
          <Button onClick={() => setNewOpen(true)} disabled={!connected}>
            <Plus className="size-4" /> New conversation
          </Button>
        </div>
      </div>

      {settings && !connected && (
        <div className="bg-card flex flex-wrap items-center justify-between gap-3 rounded-2xl border px-4 py-3 text-sm">
          <span>No WhatsApp number is connected yet.</span>
          {can("whatsapp.manage") && (
            <Button size="sm" variant="outline" asChild>
              <Link href="/settings/whatsapp">
                <Settings2 className="size-4" /> Connect WhatsApp
              </Link>
            </Button>
          )}
        </div>
      )}

      <div className="grid min-h-0 flex-1 grid-cols-1 gap-4 md:grid-cols-[340px_1fr]">
        <div className="bg-card flex min-h-0 flex-col gap-2 rounded-2xl border p-2 shadow-xs">
          <div className="flex gap-1 px-1 pt-1">
            {FILTERS.map((f) => (
              <button
                key={f.key}
                type="button"
                onClick={() => setFilter(f.key)}
                className={cn(
                  "rounded-full border px-3 py-1 text-xs font-medium transition-colors",
                  filter === f.key ? "border-primary bg-primary/10 text-primary" : "text-muted-foreground hover:text-foreground",
                )}
              >
                {f.label}
              </button>
            ))}
          </div>
          <div className="relative px-1">
            <Search className="text-muted-foreground absolute top-1/2 left-4 size-4 -translate-y-1/2" />
            <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search conversations" className="pl-9" />
          </div>
          <div className="min-h-0 flex-1 overflow-y-auto">
            <WhatsappConversationList
              conversations={conversations}
              loading={isLoading}
              selectedId={selectedId}
              onSelect={(c) => setSelectedId(c.id)}
              onDeleted={(id) => setSelectedId((cur) => (cur === id ? null : cur))}
            />
          </div>
        </div>

        <div className="bg-card flex min-h-0 flex-col rounded-2xl border shadow-xs">
          {!selected ? (
            <div className="text-muted-foreground flex h-full flex-col items-center justify-center gap-2 text-sm">
              <MessageCircle className="size-8 opacity-40" /> Select a conversation to view messages
            </div>
          ) : (
            <>
              <div className="flex flex-wrap items-center justify-between gap-2 border-b p-3">
                <div className="flex min-w-0 items-center gap-3">
                  <EntityAvatar name={displayName(selected)} size="md" />
                  <div className="min-w-0">
                    <p className="truncate font-semibold">{displayName(selected)}</p>
                    <p className="text-muted-foreground flex flex-wrap items-center gap-2 text-xs">
                      <span className="font-mono">+{selected.phone}</span>
                      {selected.stage_name && <StagePill name={selected.stage_name} color={selected.stage_color} className="py-0" />}
                      {selected.lead_id && (
                        <Link href={`/leads/${selected.lead_id}`} className="hover:text-foreground underline-offset-4 hover:underline">
                          Open lead
                        </Link>
                      )}
                    </p>
                  </div>
                </div>
                <span
                  className={cn(
                    "rounded-full border px-2.5 py-0.5 text-xs font-medium",
                    selected.within_window
                      ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
                      : "bg-muted text-muted-foreground",
                  )}
                >
                  {selected.within_window ? "Session active" : "Session closed"}
                </span>
              </div>
              <div className="min-h-0 flex-1 overflow-y-auto">
                <WhatsappThread conversationId={selected.id} />
              </div>
              <WhatsappComposeForm conversation={selected} />
            </>
          )}
        </div>
      </div>

      <WhatsappNewConversationDialog open={newOpen} onOpenChange={setNewOpen} onStarted={(c) => setSelectedId(c.id)} />
    </div>
  );
}
