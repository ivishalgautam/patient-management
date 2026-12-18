"use client";
import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "@/lib/toast";
import { Loader2, Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { errorMessage } from "@/hooks/use-leads-module";
import { deleteConsentTemplate, getConsentTemplates, saveConsentTemplate } from "@/services/consent-service";

const FIELDS = ["patient_name", "clinic_name", "doctor_name", "treatment", "teeth", "date"];

// The practice's consent forms. A few common ones are added the first time.
export default function ConsentTemplatesPage() {
  const queryClient = useQueryClient();
  const { data: templates = [], isLoading } = useQuery({ queryKey: ["consent-templates"], queryFn: getConsentTemplates, select: (r) => r.data });
  const [editing, setEditing] = useState(null);
  const current = editing ?? (templates[0] ? { ...templates[0] } : null);

  const save = useMutation({
    mutationFn: saveConsentTemplate,
    onSuccess: (res) => {
      queryClient.invalidateQueries(["consent-templates"]);
      setEditing({ ...res.data });
      toast.success("Form saved.");
    },
    onError: (e) => toast.error(errorMessage(e)),
  });
  const remove = useMutation({
    mutationFn: deleteConsentTemplate,
    onSuccess: () => {
      queryClient.invalidateQueries(["consent-templates"]);
      setEditing(null);
      toast.success("Form deleted.");
    },
    onError: (e) => toast.error(errorMessage(e)),
  });

  if (isLoading) return <p className="text-sm text-muted-foreground">Loading…</p>;

  return (
    <div className="grid gap-4 lg:grid-cols-[260px_1fr]">
      <div className="space-y-2">
        <Button variant="outline" className="w-full" onClick={() => setEditing({ name: "", body: "" })}>
          <Plus /> New form
        </Button>
        <ul className="rounded-xl border bg-card p-1">
          {templates.map((t) => (
            <li key={t.id}>
              <button
                type="button"
                onClick={() => setEditing({ ...t })}
                className={`w-full rounded-md px-3 py-2 text-left text-sm ${current?.id === t.id ? "bg-muted font-medium" : "hover:bg-muted/60"}`}
              >
                {t.name}
              </button>
            </li>
          ))}
        </ul>
      </div>
      {current ? (
        <form
          className="space-y-4 rounded-xl border bg-card p-5"
          onSubmit={(e) => {
            e.preventDefault();
            save.mutate({ id: current.id, name: current.name, body: current.body });
          }}
        >
          <div className="space-y-1">
            <Label htmlFor="tpl-name">Name</Label>
            <Input id="tpl-name" value={current.name} onChange={(e) => setEditing({ ...current, name: e.target.value })} placeholder="e.g. Wisdom tooth surgery" />
          </div>
          <div className="space-y-1">
            <Label htmlFor="tpl-body">Text</Label>
            <Textarea id="tpl-body" value={current.body} onChange={(e) => setEditing({ ...current, body: e.target.value })} rows={16} className="leading-relaxed" />
            <p className="text-xs text-muted-foreground">
              Filled in automatically: {FIELDS.map((f) => <code key={f} className="mr-1 rounded bg-muted px-1">{`{{${f}}}`}</code>)}
            </p>
          </div>
          <div className="flex justify-between gap-2">
            {current.id ? (
              <Button type="button" variant="ghost" className="text-destructive" disabled={remove.isLoading} onClick={() => remove.mutate(current.id)}>
                <Trash2 /> Delete
              </Button>
            ) : (
              <span />
            )}
            <Button type="submit" disabled={save.isLoading}>
              {save.isLoading && <Loader2 className="animate-spin" />}
              Save
            </Button>
          </div>
        </form>
      ) : null}
    </div>
  );
}
