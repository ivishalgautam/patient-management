"use client";
import { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { useFinalizeFacebook, usePipelines } from "@/hooks/use-leads-module";
import { getFacebookForms, getFacebookPages } from "@/services/leads-module-service";
import { SimpleSelect } from "@/features/leads/components/shared";

// Second half of "Connect Facebook": pick the Page, the Lead Ad forms and
// where new leads go. The session id comes back from the OAuth callback.
export default function FacebookSelectPage() {
  const router = useRouter();
  const session = useSearchParams().get("session");
  const { data: pipelines = [] } = usePipelines();
  const [pageId, setPageId] = useState(null);
  const [formIds, setFormIds] = useState([]);
  const [pipelineId, setPipelineId] = useState(null);
  const [stageId, setStageId] = useState(null);
  const finalize = useFinalizeFacebook({ onSuccess: (res) => router.replace(`/settings/integrations/${res.data.id}`) });

  const pages = useQuery({
    queryKey: ["fb-pages", session],
    queryFn: () => getFacebookPages(session).then((r) => r.data),
    enabled: !!session,
    retry: false,
  });
  const forms = useQuery({
    queryKey: ["fb-forms", session, pageId],
    queryFn: () => getFacebookForms(session, pageId).then((r) => r.data),
    enabled: !!session && !!pageId,
  });
  const pipeline = pipelines.find((p) => p.id === pipelineId) ?? pipelines.find((p) => p.is_default);
  const page = pages.data?.find((p) => p.id === pageId);

  if (!session) return <p className="text-sm text-muted-foreground">Start from Lead integrations → Connect Facebook.</p>;
  if (pages.isError) return <p className="text-sm text-red-700 dark:text-red-300">{pages.error?.message ?? "This connection session expired. Connect again."}</p>;

  return (
    <Card className="max-w-2xl">
      <CardHeader>
        <CardTitle>Connect a Facebook Page</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="space-y-1.5">
          <Label>Page</Label>
          <SimpleSelect
            value={pageId}
            onChange={(v) => {
              setPageId(v);
              setFormIds([]);
            }}
            placeholder={pages.isLoading ? "Loading pages…" : "Choose a page"}
            options={(pages.data ?? []).map((p) => ({ value: p.id, label: p.name }))}
          />
        </div>
        {pageId && (
          <div className="space-y-1.5">
            <Label>Lead forms (none selected = all forms on the page)</Label>
            <div className="space-y-1 rounded-md border p-2">
              {forms.isLoading && <p className="text-sm text-muted-foreground">Loading forms…</p>}
              {(forms.data ?? []).map((f) => (
                <label key={f.id} className="flex items-center gap-2 text-sm">
                  <Checkbox
                    checked={formIds.includes(f.id)}
                    onCheckedChange={(c) => setFormIds((ids) => (c ? [...ids, f.id] : ids.filter((x) => x !== f.id)))}
                  />
                  {f.name} <span className="text-xs text-muted-foreground">({f.status})</span>
                </label>
              ))}
              {forms.data?.length === 0 && <p className="text-sm text-muted-foreground">This page has no lead forms yet.</p>}
            </div>
          </div>
        )}
        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-1.5">
            <Label>Pipeline</Label>
            <SimpleSelect value={pipeline?.id} onChange={setPipelineId} options={pipelines.map((p) => ({ value: p.id, label: p.name }))} />
          </div>
          <div className="space-y-1.5">
            <Label>Stage</Label>
            <SimpleSelect
              value={stageId ?? pipeline?.stages[0]?.id}
              onChange={setStageId}
              options={(pipeline?.stages ?? []).map((s) => ({ value: s.id, label: s.name }))}
            />
          </div>
        </div>
        <Button
          disabled={!pageId || !pipeline || finalize.isLoading}
          onClick={() =>
            finalize.mutate({
              session,
              page_id: pageId,
              form_ids: formIds,
              forms: (forms.data ?? []).filter((f) => formIds.includes(f.id)).map(({ id, name }) => ({ id, name })),
              default_pipeline_id: pipeline.id,
              default_stage_id: stageId ?? pipeline.stages[0].id,
            })
          }
        >
          {finalize.isLoading ? "Connecting…" : `Connect ${page?.name ?? "page"}`}
        </Button>
      </CardContent>
    </Card>
  );
}
