"use client";
import { Mail, MessageCircle, Phone } from "lucide-react";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";

// WhatsApp / call / email buttons (BW Task's channel actions), each in its
// own channel colour. They open the phone's own apps; nothing is sent from
// the dashboard.
const SIZE = { sm: "size-7", md: "size-9" };
const digits = (phone) => String(phone ?? "").replace(/\D/g, "");

function ChannelButton({ href, label, className, size, children }) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <a
          href={href}
          target={href.startsWith("http") ? "_blank" : undefined}
          rel="noreferrer"
          aria-label={label}
          onClick={(e) => e.stopPropagation()}
          onPointerDown={(e) => e.stopPropagation()}
          className={cn("inline-flex items-center justify-center rounded-lg border transition-colors", SIZE[size], className)}
        >
          {children}
        </a>
      </TooltipTrigger>
      <TooltipContent>{label}</TooltipContent>
    </Tooltip>
  );
}

export default function ChannelActions({ phone, email, size = "sm", className }) {
  const number = digits(phone);
  // Indian 10-digit numbers get the country code for wa.me.
  const wa = number.length === 10 ? `91${number}` : number;
  if (!number && !email) return null;
  const icon = size === "sm" ? "size-3.5" : "size-4";
  return (
    <TooltipProvider delayDuration={200}>
      <div className={cn("flex items-center gap-1.5", className)}>
        {number && (
          <ChannelButton
            href={`https://wa.me/${wa}`}
            label="Message on WhatsApp"
            size={size}
            className="border-emerald-500/20 bg-emerald-500/10 text-emerald-700 hover:bg-emerald-500/20 dark:text-emerald-300"
          >
            <MessageCircle className={icon} />
          </ChannelButton>
        )}
        {number && (
          <ChannelButton
            href={`tel:+${wa}`}
            label="Call"
            size={size}
            className="border-sky-500/20 bg-sky-500/10 text-sky-700 hover:bg-sky-500/20 dark:text-sky-300"
          >
            <Phone className={icon} />
          </ChannelButton>
        )}
        {email && (
          <ChannelButton
            href={`mailto:${email}`}
            label="Send email"
            size={size}
            className="border-violet-500/20 bg-violet-500/10 text-violet-700 hover:bg-violet-500/20 dark:text-violet-300"
          >
            <Mail className={icon} />
          </ChannelButton>
        )}
      </div>
    </TooltipProvider>
  );
}
