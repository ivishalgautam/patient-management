"use client";
import Link from "next/link";
import { Loader2, MessageCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useEnsureWhatsappConversation, useLeadWhatsappConversation, useWhatsappSettings } from "@/hooks/use-whatsapp";
import { cn } from "@/lib/utils";
import WhatsappThread from "./whatsapp-thread";
import WhatsappComposeForm from "./whatsapp-compose-form";

// WhatsApp tab on the lead page: the lead's thread and composer (BW Task's
// lead WhatsApp panel). Opens a conversation row on first use.
export default function LeadWhatsappPanel({ lead }) {
  const { data: settings } = useWhatsappSettings();
  const connected = !!settings?.account;
  const { data: conversation, isLoading, refetch } = useLeadWhatsappConversation(lead.id, connected && !!lead.phone);
  const ensure = useEnsureWhatsappConversation({ onSuccess: () => refetch() });

  if (!lead.phone) return <Empty>Add a phone number to this lead to message them on WhatsApp.</Empty>;
  if (settings && !connected)
    return (
      <Empty>
        No WhatsApp number is connected.{" "}
        <Link href="/settings/whatsapp" className="underline underline-offset-4">
          Connect WhatsApp
        </Link>
      </Empty>
    );
  if (isLoading) return <Empty>Loading…</Empty>;
  if (!conversation)
    return (
      <Empty>
        <p>No WhatsApp messages with {lead.full_name} yet.</p>
        <Button className="mt-3" disabled={ensure.isLoading} onClick={() => ensure.mutate({ lead_id: lead.id })}>
          {ensure.isLoading ? <Loader2 className="size-4 animate-spin" /> : <MessageCircle className="size-4" />} Start conversation
        </Button>
      </Empty>
    );

  return (
    <div className="flex h-[32rem] flex-col overflow-hidden rounded-2xl border border-(--line) bg-(--surface)">
      <div className="flex items-center justify-between gap-2 border-b px-3 py-2 text-sm">
        <span className="font-mono text-xs">+{conversation.phone}</span>
        <div className="flex items-center gap-2">
          <span
            className={cn(
              "rounded-full border px-2.5 py-0.5 text-xs font-medium",
              conversation.within_window ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300" : "bg-muted text-muted-foreground",
            )}
          >
            {conversation.within_window ? "Session active" : "Session closed"}
          </span>
          <Link href={`/whatsapp?c=${conversation.id}`} className="text-muted-foreground hover:text-foreground text-xs underline-offset-4 hover:underline">
            Open in inbox
          </Link>
        </div>
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto">
        <WhatsappThread conversationId={conversation.id} />
      </div>
      <WhatsappComposeForm conversation={conversation} />
    </div>
  );
}

function Empty({ children }) {
  return <div className="text-muted-foreground rounded-2xl border border-dashed border-(--line) p-10 text-center text-sm">{children}</div>;
}
