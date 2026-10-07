"use client";
import { useEffect, useState } from "react";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { templateVariableFields } from "@/lib/whatsapp-template";
import WhatsappPhonePreview from "./whatsapp-phone-preview";

// "Fill template variables" before sending (BW Task's TemplateVariableForm).
export default function TemplateVariableDialog({ template, open, onOpenChange, onSubmit, pending, defaults = {} }) {
  const fields = templateVariableFields(template);
  const [headerUrl, setHeaderUrl] = useState("");
  const [header, setHeader] = useState([]);
  const [body, setBody] = useState([]);
  useEffect(() => {
    if (!open) return;
    setHeaderUrl("");
    setHeader(Array(fields.header?.count || 0).fill(""));
    setBody(Array.from({ length: fields.bodyCount }, (_, i) => (i === 0 ? defaults.firstBody ?? "" : "")));
  }, [open, template?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  const variables = {};
  if (fields.header?.type === "image") variables.header_image_url = headerUrl;
  if (fields.header?.type === "document") variables.header_document_url = headerUrl;
  if (fields.header?.type === "video") variables.header_video_url = headerUrl;
  if (fields.header?.type === "text") variables.header = header;
  if (fields.bodyCount) variables.body = body;
  const complete = (!["image", "document", "video"].includes(fields.header?.type) || headerUrl) && body.every(Boolean) && header.every(Boolean);

  const preview = (template?.components ?? []).map((c) =>
    c.type === "BODY"
      ? { ...c, text: body.reduce((t, v, i) => t.replaceAll(`{{${i + 1}}}`, v || `{{${i + 1}}}`), c.text) }
      : c.type === "HEADER" && c.format === "TEXT"
        ? { ...c, text: header.reduce((t, v, i) => t.replaceAll(`{{${i + 1}}}`, v || `{{${i + 1}}}`), c.text ?? "") }
        : c,
  );

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>Fill template variables</DialogTitle>
          <DialogDescription>Enter the values for “{template?.name}” before sending.</DialogDescription>
        </DialogHeader>
        <div className="grid gap-4 md:grid-cols-[1fr_240px]">
          <div className="space-y-3">
            {["image", "document", "video"].includes(fields.header?.type) && (
              <div className="space-y-1.5">
                <Label htmlFor="wa-header-url" className="capitalize">
                  {fields.header.type} link (https)
                </Label>
                <Input id="wa-header-url" value={headerUrl} onChange={(e) => setHeaderUrl(e.target.value)} placeholder="https://…" />
              </div>
            )}
            {header.map((value, i) => (
              <div key={`h${i}`} className="space-y-1.5">
                <Label>Header {`{{${i + 1}}}`}</Label>
                <Input value={value} onChange={(e) => setHeader(header.map((x, j) => (j === i ? e.target.value : x)))} />
              </div>
            ))}
            {body.map((value, i) => (
              <div key={`b${i}`} className="space-y-1.5">
                <Label>Body {`{{${i + 1}}}`}</Label>
                <Input value={value} onChange={(e) => setBody(body.map((x, j) => (j === i ? e.target.value : x)))} />
              </div>
            ))}
          </div>
          <WhatsappPhonePreview components={preview} />
        </div>
        <DialogFooter>
          <Button variant="secondary" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button disabled={!complete || pending} onClick={() => onSubmit(variables)}>
            {pending && <Loader2 className="size-4 animate-spin" />} Send template
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
