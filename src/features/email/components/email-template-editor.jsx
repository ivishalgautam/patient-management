"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlignCenter,
  AlignLeft,
  AlignRight,
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  Heading1,
  Image as ImageIcon,
  Link2,
  Loader2,
  Minus,
  MoveVertical,
  MousePointerClick,
  Pilcrow,
  Plus,
  Trash2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { SimpleSelect } from "@/features/leads/components/shared";
import { useCreateEmailTemplate, useEmailTemplate, useEmailTemplateMeta, useUpdateEmailTemplate } from "@/hooks/use-email";
import { previewEmailDraft } from "@/services/email-service";
import { cn } from "@/lib/utils";
import { EmailPreviewFrame, categoryLabel } from "./email-template-list";

const BLOCK_TYPES = [
  { type: "title", label: "Title", icon: Heading1, make: () => ({ text: "Heading", align: "left" }) },
  { type: "paragraph", label: "Text", icon: Pilcrow, make: () => ({ text: "", align: "left" }) },
  { type: "button", label: "Button", icon: MousePointerClick, make: () => ({ text: "Book an appointment", url: "https://", color: "#0f766e", align: "center" }) },
  { type: "image", label: "Image", icon: ImageIcon, make: () => ({ src: "", alt: "", link: "", width: 600, align: "center" }) },
  { type: "divider", label: "Divider", icon: Minus, make: () => ({}) },
  { type: "spacer", label: "Space", icon: MoveVertical, make: () => ({ height: 24 }) },
  { type: "social", label: "Links", icon: Link2, make: () => ({ links: [{ platform: "Instagram", url: "https://" }] }) },
];
const STARTER = [
  { id: "b1", type: "title", text: "Hi {{first_name}},", align: "left" },
  { id: "b2", type: "paragraph", text: "Write your message here.", align: "left" },
  { id: "b3", type: "button", text: "Book an appointment", url: "https://", color: "#0f766e", align: "center" },
];
const newId = () => `b${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;

// Template editor: blocks (added, reordered and edited in a list) or raw
// HTML, with a live preview filled with sample values.
export default function EmailTemplateEditor({ id }) {
  const router = useRouter();
  const isNew = !id;
  const { data: template, isLoading } = useEmailTemplate(id);
  const { data: meta } = useEmailTemplateMeta();
  const [v, setV] = useState({ name: "", subject: "", category: "general", builder_type: "blocks", is_active: true, body_html: "" });
  const [blocks, setBlocks] = useState(STARTER);
  const [preview, setPreview] = useState({ html: "", subject: "" });
  const [previewing, setPreviewing] = useState(false);
  const lastField = useRef(null); // { blockId, key } or "subject" / "html": where variables go
  const create = useCreateEmailTemplate({ onSuccess: (res) => router.replace(`/email/templates/${res.data.id}`) });
  const update = useUpdateEmailTemplate();
  const saving = create.isLoading || update.isLoading;
  const set = (patch) => setV((cur) => ({ ...cur, ...patch }));

  useEffect(() => {
    if (!template) return;
    setV({
      name: template.name,
      subject: template.subject,
      category: template.category,
      builder_type: template.builder_type,
      is_active: template.is_active,
      body_html: template.builder_type === "html" ? template.body_html : "",
    });
    setBlocks(template.content_blocks?.length ? template.content_blocks : STARTER);
  }, [template]);

  // Live preview, debounced.
  useEffect(() => {
    const t = setTimeout(async () => {
      if (v.builder_type === "blocks" && !blocks.length) return setPreview({ html: "", subject: v.subject });
      setPreviewing(true);
      try {
        const res = await previewEmailDraft({
          subject: v.subject,
          builder_type: v.builder_type,
          ...(v.builder_type === "html" ? { body_html: v.body_html } : { content_blocks: blocks }),
        });
        setPreview(res.data);
      } catch {
        // keep the last good preview (e.g. a half-typed <script> tag)
      } finally {
        setPreviewing(false);
      }
    }, 500);
    return () => clearTimeout(t);
  }, [v.subject, v.builder_type, v.body_html, blocks]);

  const patchBlock = (blockId, patch) => setBlocks((list) => list.map((b) => (b.id === blockId ? { ...b, ...patch } : b)));
  const moveBlock = (i, dir) =>
    setBlocks((list) => {
      const next = [...list];
      const j = i + dir;
      if (j < 0 || j >= next.length) return list;
      [next[i], next[j]] = [next[j], next[i]];
      return next;
    });
  const addBlock = (kind) => setBlocks((list) => [...list, { id: newId(), type: kind.type, ...kind.make() }]);

  const insertVariable = (key) => {
    const token = `{{${key}}}`;
    const target = lastField.current;
    if (target === "subject") return set({ subject: `${v.subject}${token}` });
    if (target === "html") return set({ body_html: `${v.body_html}${token}` });
    if (target?.blockId) {
      const b = blocks.find((x) => x.id === target.blockId);
      if (b) return patchBlock(b.id, { [target.key]: `${b[target.key] ?? ""}${token}` });
    }
    navigator.clipboard?.writeText(token);
  };

  const submit = (e) => {
    e.preventDefault();
    const body = {
      name: v.name.trim(),
      subject: v.subject.trim(),
      category: v.category,
      builder_type: v.builder_type,
      is_active: v.is_active,
      ...(v.builder_type === "html" ? { body_html: v.body_html } : { content_blocks: blocks }),
    };
    if (isNew) create.mutate(body);
    else update.mutate({ id, ...body });
  };

  if (!isNew && isLoading) return <p className="text-muted-foreground text-sm">Loading…</p>;
  const valid = v.name.trim() && v.subject.trim() && (v.builder_type === "html" ? v.body_html.trim() : blocks.length);

  return (
    <form onSubmit={submit} className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Button type="button" size="icon" variant="ghost" asChild>
            <Link href="/email/templates" aria-label="Back to templates">
              <ArrowLeft className="size-4" />
            </Link>
          </Button>
          <h2 className="text-2xl font-bold tracking-tight">{isNew ? "New email template" : v.name || "Template"}</h2>
        </div>
        <Button type="submit" disabled={!valid || saving}>
          {saving && <Loader2 className="size-4 animate-spin" />} Save template
        </Button>
      </div>

      <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <div className="space-y-4">
          <section className="bg-card grid gap-3 rounded-2xl border p-4 shadow-xs sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="et-name">Name</Label>
              <Input id="et-name" value={v.name} onChange={(e) => set({ name: e.target.value })} placeholder="e.g. Consultation follow-up" maxLength={255} required />
            </div>
            <div className="space-y-1.5">
              <Label>Category</Label>
              <SimpleSelect value={v.category} onChange={(category) => set({ category: category ?? "general" })} options={(meta?.categories ?? ["general"]).map((c) => ({ value: c, label: categoryLabel(c) }))} />
            </div>
            <div className="space-y-1.5 sm:col-span-2">
              <Label htmlFor="et-subject">Subject</Label>
              <Input
                id="et-subject"
                value={v.subject}
                onFocus={() => (lastField.current = "subject")}
                onChange={(e) => set({ subject: e.target.value })}
                placeholder="e.g. {{first_name}}, your check-up is due"
                maxLength={255}
                required
              />
            </div>
            <div className="flex flex-wrap items-center justify-between gap-3 sm:col-span-2">
              <div className="bg-muted/60 inline-flex gap-0.5 rounded-lg border p-1">
                {[
                  ["blocks", "Blocks"],
                  ["html", "HTML"],
                ].map(([key, label]) => (
                  <Button key={key} type="button" size="sm" variant={v.builder_type === key ? "default" : "ghost"} className="h-7 rounded-md px-3 text-xs" onClick={() => set({ builder_type: key })}>
                    {label}
                  </Button>
                ))}
              </div>
              <label className="flex items-center gap-2 text-sm">
                <Switch checked={v.is_active} onCheckedChange={(is_active) => set({ is_active })} /> Active
              </label>
            </div>
          </section>

          <section className="bg-card space-y-2 rounded-2xl border p-4 shadow-xs">
            <p className="text-sm font-medium">Insert a field</p>
            <div className="flex flex-wrap gap-1">
              {(meta?.variables ?? []).map((x) => (
                <button
                  key={x.key}
                  type="button"
                  title={x.label}
                  onClick={() => insertVariable(x.key)}
                  className="text-muted-foreground hover:text-foreground hover:border-primary rounded-full border px-2 py-0.5 font-mono text-[11px]"
                >
                  {`{{${x.key}}}`}
                </button>
              ))}
            </div>
            <p className="text-muted-foreground text-xs">Click a field to add it to the box you last typed in.</p>
          </section>

          {v.builder_type === "html" ? (
            <section className="bg-card space-y-1.5 rounded-2xl border p-4 shadow-xs">
              <Label htmlFor="et-html">HTML</Label>
              <Textarea
                id="et-html"
                rows={18}
                className="font-mono text-xs"
                value={v.body_html}
                onFocus={() => (lastField.current = "html")}
                onChange={(e) => set({ body_html: e.target.value })}
                placeholder="<p>Hi {{first_name}},</p>"
              />
              <p className="text-muted-foreground text-xs">Scripts aren&apos;t allowed. Use inline styles; many email apps ignore &lt;style&gt; tags.</p>
            </section>
          ) : (
            <section className="space-y-2">
              {blocks.map((b, i) => (
                <BlockEditor
                  key={b.id}
                  block={b}
                  first={i === 0}
                  last={i === blocks.length - 1}
                  onChange={(patch) => patchBlock(b.id, patch)}
                  onMove={(dir) => moveBlock(i, dir)}
                  onRemove={() => setBlocks((list) => list.filter((x) => x.id !== b.id))}
                  onFocusField={(key) => (lastField.current = { blockId: b.id, key })}
                />
              ))}
              <div className="bg-card flex flex-wrap gap-1.5 rounded-2xl border border-dashed p-3">
                <span className="text-muted-foreground flex items-center gap-1 pr-1 text-xs">
                  <Plus className="size-3.5" /> Add
                </span>
                {BLOCK_TYPES.map((k) => (
                  <Button key={k.type} type="button" size="sm" variant="outline" className="h-7 text-xs" onClick={() => addBlock(k)}>
                    <k.icon className="size-3.5" /> {k.label}
                  </Button>
                ))}
              </div>
            </section>
          )}
        </div>

        <section className="bg-card h-fit space-y-2 rounded-2xl border p-4 shadow-xs xl:sticky xl:top-20">
          <div className="flex items-center justify-between gap-2">
            <p className="text-sm font-medium">Preview</p>
            {previewing && <Loader2 className="text-muted-foreground size-4 animate-spin" />}
          </div>
          <p className="text-muted-foreground truncate text-xs">Subject: {preview.subject || "—"}</p>
          <EmailPreviewFrame html={preview.html} className="h-[36rem]" />
          <p className="text-muted-foreground text-xs">Filled with sample values (Asha Patel).</p>
        </section>
      </div>
    </form>
  );
}

function BlockEditor({ block: b, first, last, onChange, onMove, onRemove, onFocusField }) {
  const kind = BLOCK_TYPES.find((k) => k.type === b.type);
  const field = (key) => ({ value: b[key] ?? "", onChange: (e) => onChange({ [key]: e.target.value }), onFocus: () => onFocusField(key) });
  const hasAlign = ["title", "paragraph", "button", "image"].includes(b.type);

  return (
    <div className="bg-card space-y-2 rounded-2xl border p-3 shadow-xs">
      <div className="flex items-center justify-between gap-2">
        <span className="text-muted-foreground flex items-center gap-1.5 text-xs font-medium">
          {kind && <kind.icon className="size-3.5" />} {kind?.label ?? b.type}
        </span>
        <div className="flex items-center gap-0.5">
          {hasAlign &&
            [
              ["left", AlignLeft],
              ["center", AlignCenter],
              ["right", AlignRight],
            ].map(([a, Icon]) => (
              <Button
                key={a}
                type="button"
                size="icon"
                variant="ghost"
                className={cn("size-7", (b.align ?? "left") === a && "bg-muted")}
                aria-label={`Align ${a}`}
                onClick={() => onChange({ align: a })}
              >
                <Icon className="size-3.5" />
              </Button>
            ))}
          <Button type="button" size="icon" variant="ghost" className="size-7" disabled={first} onClick={() => onMove(-1)} aria-label="Move up">
            <ArrowUp className="size-3.5" />
          </Button>
          <Button type="button" size="icon" variant="ghost" className="size-7" disabled={last} onClick={() => onMove(1)} aria-label="Move down">
            <ArrowDown className="size-3.5" />
          </Button>
          <Button type="button" size="icon" variant="ghost" className="hover:text-destructive size-7" onClick={onRemove} aria-label="Remove block">
            <Trash2 className="size-3.5" />
          </Button>
        </div>
      </div>

      {b.type === "title" && <Input {...field("text")} placeholder="Heading" />}
      {b.type === "paragraph" && <Textarea rows={4} {...field("text")} placeholder="Write your message" />}
      {b.type === "button" && (
        <div className="grid gap-2 sm:grid-cols-[1fr_1fr_auto]">
          <Input {...field("text")} placeholder="Button text" />
          <Input {...field("url")} placeholder="https://" />
          <input type="color" value={b.color ?? "#0f766e"} onChange={(e) => onChange({ color: e.target.value })} className="h-9 w-12 cursor-pointer rounded border" aria-label="Button colour" />
        </div>
      )}
      {b.type === "image" && (
        <div className="grid gap-2 sm:grid-cols-2">
          <Input {...field("src")} placeholder="Image address (https://…)" className="sm:col-span-2" />
          <Input {...field("alt")} placeholder="Description" />
          <Input {...field("link")} placeholder="Opens when clicked (optional)" />
          <div className="flex items-center gap-2 text-xs sm:col-span-2">
            Width
            <Input type="number" min={50} max={600} value={b.width ?? 600} onChange={(e) => onChange({ width: Number(e.target.value) })} className="h-8 w-24" />
            px
          </div>
        </div>
      )}
      {b.type === "spacer" && (
        <div className="flex items-center gap-2 text-xs">
          Height
          <Input type="number" min={4} max={120} value={b.height ?? 24} onChange={(e) => onChange({ height: Number(e.target.value) })} className="h-8 w-24" />
          px
        </div>
      )}
      {b.type === "social" && (
        <div className="space-y-2">
          {(b.links ?? []).map((l, i) => (
            <div key={i} className="flex gap-2">
              <Input
                value={l.platform}
                onChange={(e) => onChange({ links: b.links.map((x, j) => (j === i ? { ...x, platform: e.target.value } : x)) })}
                placeholder="Instagram"
                className="w-36"
              />
              <Input value={l.url} onChange={(e) => onChange({ links: b.links.map((x, j) => (j === i ? { ...x, url: e.target.value } : x)) })} placeholder="https://" />
              <Button type="button" size="icon" variant="ghost" aria-label="Remove link" onClick={() => onChange({ links: b.links.filter((_, j) => j !== i) })}>
                <Trash2 className="size-3.5" />
              </Button>
            </div>
          ))}
          {(b.links ?? []).length < 10 && (
            <Button type="button" size="sm" variant="outline" className="h-7 text-xs" onClick={() => onChange({ links: [...(b.links ?? []), { platform: "", url: "https://" }] })}>
              <Plus className="size-3.5" /> Add link
            </Button>
          )}
        </div>
      )}
    </div>
  );
}
