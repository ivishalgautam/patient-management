"use client";
import { useEffect, useRef } from "react";
import { MessageCircle } from "lucide-react";
import { useWhatsappMessages } from "@/hooks/use-whatsapp";
import WhatsappMessageBubble from "./whatsapp-message-bubble";

const dayLabel = (v) => new Date(v).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });

// Message history with date separators; scrolls to the newest message.
export default function WhatsappThread({ conversationId }) {
  const { data: messages = [], isLoading } = useWhatsappMessages(conversationId);
  const bottomRef = useRef(null);
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ block: "end" });
  }, [messages.length, conversationId]);

  if (isLoading) return <p className="text-muted-foreground p-6 text-center text-sm">Loading messages…</p>;
  if (!messages.length) {
    return (
      <div className="text-muted-foreground flex h-full flex-col items-center justify-center gap-2 p-8 text-sm">
        <MessageCircle className="size-8 opacity-40" /> No messages yet
      </div>
    );
  }
  return (
    <div className="space-y-3 px-4 py-3">
      {messages.map((m, i) => {
        const prev = messages[i - 1];
        const newDay = !prev || dayLabel(prev.created_at) !== dayLabel(m.created_at);
        return (
          <div key={m.id}>
            {newDay && (
              <div className="my-3 flex items-center gap-2">
                <div className="bg-border h-px flex-1" />
                <span className="text-muted-foreground text-[10px]">{dayLabel(m.created_at)}</span>
                <div className="bg-border h-px flex-1" />
              </div>
            )}
            <WhatsappMessageBubble message={m} />
          </div>
        );
      })}
      <div ref={bottomRef} />
    </div>
  );
}
