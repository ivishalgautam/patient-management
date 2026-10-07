"use client";
import { useMemo, useState } from "react";
import { Plus, RefreshCw, RotateCcw, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import {
  useDeleteWhatsappTemplate,
  useRestoreWhatsappTemplate,
  useSyncWhatsappTemplates,
  useWhatsappSettings,
  useWhatsappTemplates,
} from "@/hooks/use-whatsapp";
import { bodyText, headline } from "@/lib/whatsapp-template";
import { cn } from "@/lib/utils";
import WhatsappTemplateForm from "./whatsapp-template-form";
import WhatsappPhonePreview from "./whatsapp-phone-preview";

const CATEGORY_LABELS = { MARKETING: "Marketing", UTILITY: "Utility", AUTHENTICATION: "Authentication" };
const STATUS_STYLE = {
  PENDING: "border-sky-500/30 bg-sky-500/10 text-sky-700 dark:text-sky-300",
  REJECTED: "border-red-500/30 bg-red-500/10 text-red-700 dark:text-red-300",
  PAUSED: "bg-muted",
  DISABLED: "bg-muted",
};
const STATUS_FILTERS = ["ALL", "APPROVED", "PENDING", "REJECTED"];

// Templates grouped in category columns (BW Task's template list).
export default function WhatsappTemplateList() {
  const [tab, setTab] = useState("active");
  const [status, setStatus] = useState("ALL");
  const [creating, setCreating] = useState(false);
  const [viewing, setViewing] = useState(null);
  const { data: settings } = useWhatsappSettings();
  const { data: templates = [], isLoading } = useWhatsappTemplates({
    deleted: tab === "deleted" ? "true" : undefined,
    status: status === "ALL" ? undefined : status,
  });
  const sync = useSyncWhatsappTemplates();
  const remove = useDeleteWhatsappTemplate();
  const restore = useRestoreWhatsappTemplate();
  const connected = !!settings?.account;

  const grouped = useMemo(() => {
    const map = {};
    for (const t of templates) (map[t.category] ??= []).push(t);
    return ["MARKETING", "UTILITY", "AUTHENTICATION"].filter((c) => map[c]?.length).map((c) => [c, map[c]]);
  }, [templates]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-3xl font-bold tracking-tight">Templates</h2>
          <p className="text-muted-foreground text-sm">Approved templates start conversations and campaigns outside the 24-hour window.</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" disabled={!connected || sync.isLoading} onClick={() => sync.mutate()}>
            <RefreshCw className={cn("size-4", sync.isLoading && "animate-spin")} /> Sync from Meta
          </Button>
          <Button disabled={!connected} onClick={() => setCreating(true)}>
            <Plus className="size-4" /> New template
          </Button>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="bg-muted/60 inline-flex gap-0.5 rounded-lg border p-1">
          {[
            ["active", "Active"],
            ["deleted", "Deleted"],
          ].map(([key, label]) => (
            <Button key={key} size="sm" variant={tab === key ? "default" : "ghost"} className="h-7 rounded-md px-3 text-xs" onClick={() => setTab(key)}>
              {label}
            </Button>
          ))}
        </div>
        <div className="flex flex-wrap gap-1.5">
          {STATUS_FILTERS.map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => setStatus(s)}
              className={cn(
                "rounded-full border px-3 py-1 text-xs font-medium capitalize transition-colors",
                status === s ? "border-primary bg-primary/10 text-primary" : "text-muted-foreground hover:text-foreground",
              )}
            >
              {s.toLowerCase()}
            </button>
          ))}
        </div>
      </div>

      {!connected && settings && <p className="text-muted-foreground text-sm">Connect a WhatsApp number in Settings › WhatsApp to manage templates.</p>}
      {isLoading ? (
        <p className="text-muted-foreground text-sm">Loading templates…</p>
      ) : !templates.length ? (
        <div className="bg-card text-muted-foreground rounded-2xl border p-10 text-center text-sm">
          {tab === "deleted" ? "No deleted templates" : status === "ALL" ? "No templates yet — create one or sync from Meta." : `No ${status.toLowerCase()} templates`}
        </div>
      ) : (
        <div className="no-scrollbar flex gap-4 overflow-x-auto pb-2">
          {grouped.map(([category, list]) => (
            <div key={category} className="w-80 shrink-0 space-y-2">
              <div className="flex items-baseline gap-2 px-1">
                <p className="text-muted-foreground text-xs font-semibold tracking-wide uppercase">{CATEGORY_LABELS[category]}</p>
                <span className="text-muted-foreground text-xs">
                  {list.length} template{list.length === 1 ? "" : "s"}
                </span>
              </div>
              <div className="space-y-3">
                {list.map((t) => (
                  <div
                    key={t.id}
                    role="button"
                    tabIndex={0}
                    onClick={() => setViewing(t)}
                    onKeyDown={(e) => e.key === "Enter" && setViewing(t)}
                    className="bg-card group relative cursor-pointer overflow-hidden rounded-2xl border shadow-xs transition-shadow hover:shadow-md"
                  >
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        if (tab === "active") window.confirm(`Move "${t.name}" to Deleted? It stays in Meta.`) && remove.mutate(t.id);
                        else restore.mutate(t.id);
                      }}
                      className="bg-background/90 hover:bg-destructive absolute top-2 right-2 z-10 rounded-full p-1.5 opacity-0 shadow-sm transition-opacity group-hover:opacity-100 hover:text-white focus:opacity-100"
                      aria-label={tab === "active" ? "Delete template" : "Restore template"}
                    >
                      {tab === "active" ? <Trash2 className="size-3.5" /> : <RotateCcw className="size-3.5" />}
                    </button>
                    <div className={cn("space-y-1.5 p-4", tab === "deleted" ? "bg-muted/60" : "bg-emerald-500/[0.07]")}>
                      {t.status !== "APPROVED" && (
                        <span className={cn("inline-block rounded border px-1.5 py-0.5 text-[10.5px] font-medium capitalize", STATUS_STYLE[t.status])}>
                          {t.status.toLowerCase()}
                        </span>
                      )}
                      <p className="line-clamp-2 pr-6 text-sm font-semibold">{headline(t)}</p>
                      <p className="text-muted-foreground line-clamp-4 text-xs whitespace-pre-line">{bodyText(t)}</p>
                      {t.status === "REJECTED" && t.rejection_reason && <p className="text-destructive text-xs">{t.rejection_reason}</p>}
                    </div>
                    <div className="flex items-center justify-between border-t px-4 py-2">
                      <span className="truncate font-mono text-xs">{t.name}</span>
                      <span className="text-muted-foreground text-[10px]">{t.language}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}

      <Dialog open={creating} onOpenChange={setCreating}>
        <DialogContent className="sm:max-w-5xl">
          <DialogHeader>
            <DialogTitle>New WhatsApp template</DialogTitle>
            <DialogDescription>Submitted templates go to Meta for review — approval usually takes minutes to a few hours.</DialogDescription>
          </DialogHeader>
          <WhatsappTemplateForm onDone={() => setCreating(false)} />
        </DialogContent>
      </Dialog>

      <Dialog open={!!viewing} onOpenChange={(o) => !o && setViewing(null)}>
        <DialogContent className="sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle className="font-mono text-base">{viewing?.name}</DialogTitle>
            <DialogDescription>
              {viewing && `${CATEGORY_LABELS[viewing.category]} · ${viewing.language} · ${viewing.status.toLowerCase()}`}
            </DialogDescription>
          </DialogHeader>
          <WhatsappPhonePreview components={viewing?.components ?? []} />
        </DialogContent>
      </Dialog>
    </div>
  );
}
