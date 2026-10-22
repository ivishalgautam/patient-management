"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Copy, Eye, FileText, Plus, Search, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { formatDateTime } from "@/features/leads/components/shared";
import { useDeleteEmailTemplate, useDuplicateEmailTemplate, useEmailTemplateMeta, useEmailTemplates } from "@/hooks/use-email";
import { previewEmailTemplate } from "@/services/email-service";
import { cn } from "@/lib/utils";

export const categoryLabel = (c = "") => c.replace(/_/g, " ").replace(/^\w/, (x) => x.toUpperCase());

// Email templates as cards, filtered by category and name.
export default function EmailTemplateList() {
  const router = useRouter();
  const [category, setCategory] = useState(null);
  const [search, setSearch] = useState("");
  const [q, setQ] = useState("");
  const [preview, setPreview] = useState(null);
  const { data: meta } = useEmailTemplateMeta();
  const { data: templates = [], isLoading } = useEmailTemplates({ category: category ?? undefined, q: q || undefined });
  const duplicate = useDuplicateEmailTemplate({ onSuccess: (res) => router.push(`/email/templates/${res.data.id}`) });
  const remove = useDeleteEmailTemplate();

  useEffect(() => {
    const t = setTimeout(() => setQ(search.trim()), 300);
    return () => clearTimeout(t);
  }, [search]);

  const openPreview = async (t) => {
    setPreview({ name: t.name, loading: true });
    try {
      const res = await previewEmailTemplate(t.id);
      setPreview({ name: t.name, ...res.data });
    } catch {
      setPreview(null);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-3xl font-bold tracking-tight">Email templates</h2>
          <p className="text-muted-foreground text-sm">Reusable emails for the inbox, campaigns and automation. Fields like {"{{first_name}}"} are filled for each person.</p>
        </div>
        <Button asChild>
          <Link href="/email/templates/new">
            <Plus className="size-4" /> New template
          </Link>
        </Button>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap gap-1.5">
          {[null, ...(meta?.categories ?? [])].map((c) => (
            <button
              key={c ?? "all"}
              type="button"
              onClick={() => setCategory(c)}
              className={cn(
                "rounded-full border px-3 py-1 text-xs font-medium transition-colors",
                category === c ? "border-primary bg-primary/10 text-primary" : "text-muted-foreground hover:text-foreground",
              )}
            >
              {c ? categoryLabel(c) : "All"}
            </button>
          ))}
        </div>
        <div className="relative w-full sm:w-64">
          <Search className="text-muted-foreground absolute top-1/2 left-3 size-4 -translate-y-1/2" />
          <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search templates" className="pl-9" />
        </div>
      </div>

      {isLoading ? (
        <p className="text-muted-foreground text-sm">Loading templates…</p>
      ) : !templates.length ? (
        <div className="bg-card text-muted-foreground rounded-2xl border p-10 text-center text-sm">
          <FileText className="mx-auto mb-2 size-8 opacity-40" />
          {q || category ? "No templates match" : "No templates yet. Create one to use in emails, campaigns and automation."}
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {templates.map((t) => (
            <div key={t.id} className="bg-card group flex flex-col overflow-hidden rounded-2xl border shadow-xs transition-shadow hover:shadow-md">
              <Link href={`/email/templates/${t.id}`} className="flex-1 space-y-1.5 p-4">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="bg-muted rounded px-1.5 py-0.5 text-[10.5px] font-medium">{categoryLabel(t.category)}</span>
                  {t.builder_type === "html" && <span className="bg-muted rounded px-1.5 py-0.5 font-mono text-[10.5px]">HTML</span>}
                  {!t.is_active && <span className="rounded border px-1.5 py-0.5 text-[10.5px]">Inactive</span>}
                </div>
                <p className="line-clamp-1 font-semibold">{t.name}</p>
                <p className="text-muted-foreground line-clamp-2 text-sm">{t.subject}</p>
              </Link>
              <div className="flex items-center justify-between border-t px-4 py-2">
                <span className="text-muted-foreground text-xs">
                  {t.sent_count} sent · {formatDateTime(t.updated_at)}
                </span>
                <div className="flex gap-0.5">
                  <Button size="icon" variant="ghost" className="size-7" aria-label="Preview" onClick={() => openPreview(t)}>
                    <Eye className="size-3.5" />
                  </Button>
                  <Button size="icon" variant="ghost" className="size-7" aria-label="Copy" disabled={duplicate.isLoading} onClick={() => duplicate.mutate(t.id)}>
                    <Copy className="size-3.5" />
                  </Button>
                  <Button
                    size="icon"
                    variant="ghost"
                    className="hover:text-destructive size-7"
                    aria-label="Delete"
                    onClick={() => window.confirm(`Delete "${t.name}"?`) && remove.mutate(t.id)}
                  >
                    <Trash2 className="size-3.5" />
                  </Button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      <Dialog open={!!preview} onOpenChange={(o) => !o && setPreview(null)}>
        <DialogContent className="sm:max-w-3xl">
          <DialogHeader>
            <DialogTitle>{preview?.name}</DialogTitle>
            <DialogDescription>{preview?.subject ? `Subject: ${preview.subject}` : "Filled with sample values"}</DialogDescription>
          </DialogHeader>
          {preview?.loading ? <p className="text-muted-foreground text-sm">Loading…</p> : <EmailPreviewFrame html={preview?.html} />}
        </DialogContent>
      </Dialog>
    </div>
  );
}

// Renders email HTML without letting it run scripts or reach the app.
export function EmailPreviewFrame({ html, className }) {
  return <iframe title="Email preview" sandbox="" srcDoc={html ?? ""} className={cn("h-[32rem] w-full rounded-lg border bg-white", className)} />;
}
