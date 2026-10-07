"use client";
import { ExternalLink, Phone, Reply } from "lucide-react";
import FormattedText from "./formatted-text";

const BUTTON_ICON = { URL: ExternalLink, PHONE_NUMBER: Phone, QUICK_REPLY: Reply };

// Template preview as a WhatsApp chat bubble (BW Task's phone preview).
export default function WhatsappPhonePreview({ components = [] }) {
  const header = components.find((c) => c.type === "HEADER");
  const body = components.find((c) => c.type === "BODY");
  const footer = components.find((c) => c.type === "FOOTER");
  const buttons = components.find((c) => c.type === "BUTTONS")?.buttons ?? [];

  return (
    <div className="mx-auto w-full max-w-72 rounded-[1.6rem] border bg-[#efeae2] p-3 shadow-sm dark:bg-[#0b141a]">
      <div className="rounded-lg rounded-tl-none bg-white p-3 text-sm text-[#111b21] shadow-xs dark:bg-[#202c33] dark:text-[#e9edef]">
        {header?.format === "TEXT" && header.text && (
          <p className="mb-1 font-semibold">
            <FormattedText text={header.text} />
          </p>
        )}
        {header?.format && header.format !== "TEXT" && (
          <div className="mb-2 flex h-28 items-center justify-center rounded bg-black/10 text-xs capitalize dark:bg-white/10">
            {header.format.toLowerCase()} attachment
          </div>
        )}
        <p className="break-words whitespace-pre-wrap">
          {body?.text ? <FormattedText text={body.text} /> : <span className="opacity-50">Your message body…</span>}
        </p>
        {footer?.text && <p className="mt-1 text-xs opacity-55">{footer.text}</p>}
        <p className="mt-1 text-right text-[10px] opacity-50">10:30</p>
        {buttons.length > 0 && (
          <div className="-mx-3 mt-2 -mb-3 border-t border-black/10 dark:border-white/10">
            {buttons.map((btn, i) => {
              const Icon = BUTTON_ICON[btn.type] ?? Reply;
              return (
                <div
                  key={i}
                  className="flex items-center justify-center gap-1.5 border-black/10 px-3 py-2 text-sm font-medium text-[#00a5f4] dark:border-white/10"
                  style={{ borderTopWidth: i > 0 ? 1 : 0 }}
                >
                  <Icon className="size-3.5" aria-hidden />
                  {btn.text || "Button"}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
