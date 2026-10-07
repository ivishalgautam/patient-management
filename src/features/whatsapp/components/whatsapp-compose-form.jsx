"use client";
import { useEffect, useRef, useState } from "react";
import { Bold, Code, Italic, Loader2, Send, Strikethrough } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { useSendWhatsappMessage, useWhatsappTemplates } from "@/hooks/use-whatsapp";
import { SimpleSelect } from "@/features/leads/components/shared";
import { needsVariables } from "@/lib/whatsapp-template";
import { cn } from "@/lib/utils";
import TemplateVariableDialog from "./template-variable-dialog";

const MARKERS = { bold: "*", italic: "_", strike: "~", mono: "```" };

// Composer under a thread (BW Task's compose form): free text with WhatsApp
// formatting inside the 24-hour window, approved templates any time.
export default function WhatsappComposeForm({ conversation }) {
  const withinWindow = conversation.within_window;
  const [mode, setMode] = useState(withinWindow ? "text" : "template");
  const [text, setText] = useState("");
  const [templateId, setTemplateId] = useState(null);
  const [variablesOpen, setVariablesOpen] = useState(false);
  const textareaRef = useRef(null);
  const { data: templates = [] } = useWhatsappTemplates({ status: "APPROVED" });
  const send = useSendWhatsappMessage(conversation.id);
  const template = templates.find((t) => t.id === templateId);

  useEffect(() => setMode(withinWindow ? "text" : "template"), [withinWindow, conversation.id]);

  const applyFormat = (key) => {
    const el = textareaRef.current;
    if (!el) return;
    const m = MARKERS[key];
    const { selectionStart: a, selectionEnd: b } = el;
    const next = `${text.slice(0, a)}${m}${text.slice(a, b)}${m}${text.slice(b)}`;
    setText(next);
    requestAnimationFrame(() => {
      el.focus();
      const pos = a === b ? a + m.length : b + m.length * 2;
      el.setSelectionRange(pos, pos);
    });
  };

  const sendText = () => text.trim() && send.mutate({ text: text.trim() }, { onSuccess: () => setText("") });
  const sendTemplate = (variables = {}) =>
    send.mutate(
      { template_id: templateId, variables },
      {
        onSuccess: () => {
          setTemplateId(null);
          setVariablesOpen(false);
        },
      },
    );

  return (
    <div className="border-t">
      {withinWindow && (
        <div className="flex gap-1 px-3 pt-2">
          {[
            ["text", "Message"],
            ["template", "Template"],
          ].map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setMode(key)}
              className={cn(
                "rounded-t-md px-3 py-1 text-xs font-medium",
                mode === key ? "bg-muted text-foreground" : "text-muted-foreground hover:text-foreground",
              )}
            >
              {label}
            </button>
          ))}
        </div>
      )}

      {mode === "template" ? (
        <div className="space-y-2 p-3">
          {!withinWindow && (
            <p className="text-muted-foreground text-xs">
              The customer hasn&apos;t messaged in the last 24 hours, so WhatsApp only allows an approved template to reopen the chat.
            </p>
          )}
          <div className="flex gap-2">
            <SimpleSelect
              value={templateId}
              onChange={setTemplateId}
              emptyLabel="Choose an approved template"
              options={templates.map((t) => ({ value: t.id, label: `${t.name} (${t.category.toLowerCase()})` }))}
            />
            <Button
              disabled={!templateId || send.isLoading}
              onClick={() => (needsVariables(template) ? setVariablesOpen(true) : sendTemplate({}))}
            >
              {send.isLoading && <Loader2 className="size-4 animate-spin" />} Send
            </Button>
          </div>
          {!templates.length && <p className="text-muted-foreground text-xs">No approved templates yet — create or sync them under WhatsApp › Templates.</p>}
          <TemplateVariableDialog
            template={template}
            open={variablesOpen}
            onOpenChange={setVariablesOpen}
            onSubmit={sendTemplate}
            pending={send.isLoading}
            defaults={{ firstBody: conversation.lead_name ?? conversation.contact_name ?? "" }}
          />
        </div>
      ) : (
        <div className="space-y-1 p-3">
          <div className="flex gap-1">
            {[
              ["bold", Bold, "Bold"],
              ["italic", Italic, "Italic"],
              ["strike", Strikethrough, "Strikethrough"],
              ["mono", Code, "Monospace"],
            ].map(([key, Icon, label]) => (
              <Button key={key} type="button" size="icon" variant="ghost" className="size-7" onClick={() => applyFormat(key)} aria-label={label}>
                <Icon className="size-3.5" />
              </Button>
            ))}
          </div>
          <div className="flex items-end gap-2">
            <Textarea
              ref={textareaRef}
              rows={2}
              value={text}
              placeholder="Type a message"
              onChange={(e) => setText(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  sendText();
                }
              }}
            />
            <Button size="icon" className="size-10 shrink-0" disabled={!text.trim() || send.isLoading} onClick={sendText} aria-label="Send">
              {send.isLoading ? <Loader2 className="size-4 animate-spin" /> : <Send className="size-4" />}
            </Button>
          </div>
          <p className="text-muted-foreground text-[11px]">Enter to send · Shift+Enter for a new line</p>
        </div>
      )}
    </div>
  );
}
