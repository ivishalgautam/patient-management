"use client";
import { AlertCircle, Check, CheckCheck, Clock, FileText } from "lucide-react";
import { cn } from "@/lib/utils";
import FormattedText from "./formatted-text";

const STATUS_ICON = { queued: Clock, sent: Check, delivered: CheckCheck, read: CheckCheck, failed: AlertCircle };
const time = (v) => new Date(v).toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit" });

// One chat bubble (BW Task's message bubble): outbound in the portal colour.
export default function WhatsappMessageBubble({ message }) {
  const outbound = message.direction === "out";
  const StatusIcon = STATUS_ICON[message.status] ?? Check;
  return (
    <div className={cn("flex w-full", outbound ? "justify-end" : "justify-start")}>
      <div
        className={cn(
          "max-w-[78%] rounded-2xl px-4 py-2 shadow-xs",
          outbound ? "bg-primary text-primary-foreground rounded-br-sm" : "bg-muted rounded-bl-sm",
        )}
      >
        {message.type === "template" && message.template_name && (
          <p className="mb-1 text-[11px] italic opacity-75">Template: {message.template_name}</p>
        )}
        {message.media_id && (
          <p className="mb-1 flex items-center gap-1.5 text-xs opacity-80">
            <FileText className="size-3.5" /> {message.media_filename || `${message.type} received`}
          </p>
        )}
        <p className="text-sm break-words whitespace-pre-wrap">
          <FormattedText text={message.body} />
        </p>
        {message.status === "failed" && message.error_message && (
          <p className={cn("mt-1 text-[11px]", outbound ? "text-white/90" : "text-destructive")}>{message.error_message}</p>
        )}
        <div className={cn("mt-1 flex items-center gap-1 text-[10px] opacity-75", outbound ? "justify-end" : "justify-start")}>
          {outbound && message.sent_by_name && <span>{message.sent_by_name} ·</span>}
          <span>{time(message.created_at)}</span>
          {outbound && (
            <StatusIcon
              className={cn("size-3", message.status === "read" && "text-sky-200", message.status === "failed" && "text-red-200")}
              aria-label={message.status}
            />
          )}
        </div>
      </div>
    </div>
  );
}
