"use client";
import Link from "next/link";
import { MoreVertical } from "lucide-react";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { useDeleteWhatsappConversation, useMarkWhatsappUnread } from "@/hooks/use-whatsapp";
import { useMyAccess } from "@/hooks/use-leads-module";
import EntityAvatar from "@/features/leads/components/design-system/entity-avatar";
import { timeAgo } from "@/features/leads/components/shared";
import { cn } from "@/lib/utils";

export const displayName = (c) => c.lead_name || c.contact_name || `+${c.phone}`;

// Conversation rows (BW Task's conversation list).
export default function WhatsappConversationList({ conversations, loading, selectedId, onSelect, onDeleted }) {
  const markUnread = useMarkWhatsappUnread();
  const remove = useDeleteWhatsappConversation();
  const { can } = useMyAccess();

  if (loading) return <p className="text-muted-foreground p-6 text-center text-sm">Loading…</p>;
  if (!conversations.length) return <p className="text-muted-foreground p-6 text-center text-sm">No conversations</p>;

  return (
    <ul className="space-y-1 pr-1">
      {conversations.map((c) => (
        <li key={c.id}>
          <div
            role="button"
            tabIndex={0}
            onClick={() => onSelect(c)}
            onKeyDown={(e) => e.key === "Enter" && onSelect(c)}
            className={cn(
              "hover:bg-muted/60 flex w-full cursor-pointer items-start gap-3 rounded-xl border-l-2 border-transparent p-3 text-left transition-colors",
              selectedId === c.id && "bg-muted border-l-primary",
            )}
          >
            <EntityAvatar name={displayName(c)} size="md" />
            <div className="min-w-0 flex-1">
              <div className="flex items-center justify-between gap-2">
                <p className={cn("truncate text-sm", c.unread_count ? "font-semibold" : "font-medium")}>{displayName(c)}</p>
                <div className="flex shrink-0 items-center gap-1">
                  <span className="text-muted-foreground text-[10px]">{timeAgo(c.last_message_at)}</span>
                  {c.unread_count > 0 && (
                    <span className="bg-primary text-primary-foreground flex h-5 min-w-5 items-center justify-center rounded-full px-1 text-[10px] font-semibold">
                      {c.unread_count}
                    </span>
                  )}
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button variant="ghost" size="icon" className="size-6" onClick={(e) => e.stopPropagation()} aria-label="Conversation actions">
                        <MoreVertical className="size-4" />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end" onClick={(e) => e.stopPropagation()}>
                      {c.lead_id && (
                        <DropdownMenuItem asChild>
                          <Link href={`/leads/${c.lead_id}`}>View lead</Link>
                        </DropdownMenuItem>
                      )}
                      <DropdownMenuItem onClick={() => markUnread.mutate(c.id)}>Mark as unread</DropdownMenuItem>
                      {can("whatsapp.manage") && (
                        <DropdownMenuItem
                          className="text-destructive"
                          onClick={() =>
                            window.confirm(`Delete the chat with ${displayName(c)}? This can't be undone.`) &&
                            remove.mutate(c.id, { onSuccess: () => onDeleted?.(c.id) })
                          }
                        >
                          Delete chat
                        </DropdownMenuItem>
                      )}
                    </DropdownMenuContent>
                  </DropdownMenu>
                </div>
              </div>
              <p className="text-muted-foreground font-mono text-[11px]">+{c.phone}</p>
              <p className="text-muted-foreground truncate text-xs">{c.last_message_preview ?? "No messages yet"}</p>
            </div>
          </div>
        </li>
      ))}
    </ul>
  );
}
