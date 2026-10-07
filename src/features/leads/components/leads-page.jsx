"use client";
import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useQueryState, parseAsInteger, parseAsString } from "nuqs";
import { Download, Kanban, List, Plus, Search } from "lucide-react";
import { toast } from "sonner";
import { downloadLeadsCsv } from "@/services/leads-module-service";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  useMyAccess,
  useBulkLeads,
  useDueFollowUps,
  useLeads,
  usePipelines,
  useTags,
} from "@/hooks/use-leads-module";
import LeadFormDialog from "./lead-form-dialog";
import LeadKanban from "./lead-kanban";
import EntityAvatar from "./design-system/entity-avatar";
import ChannelActions from "./design-system/channel-actions";
import {
  LEAD_SOURCES,
  NONE,
  OwnerSelect,
  SimpleSelect,
  StagePill,
  TagChips,
  formatDateTime,
} from "./shared";

function useDebounced(value, ms = 350) {
  const [v, setV] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setV(value), ms);
    return () => clearTimeout(t);
  }, [value, ms]);
  return v;
}

export default function LeadsPage() {
  const router = useRouter();
  const { data: pipelines = [] } = usePipelines();
  const { data: tags = [] } = useTags();
  const { data: dueFollowUps = [] } = useDueFollowUps();

  const [view, setView] = useQueryState("view", parseAsString.withDefault("list"));
  const [pipelineId, setPipelineId] = useQueryState("pipeline_id");
  const [stageId, setStageId] = useQueryState("stage_id");
  const [ownerId, setOwnerId] = useQueryState("owner_id");
  const [source, setSource] = useQueryState("source");
  const [tagId, setTagId] = useQueryState("tag_id");
  const [followUp, setFollowUp] = useQueryState("follow_up");
  const [page, setPage] = useQueryState("page", parseAsInteger.withDefault(1));
  const [search, setSearch] = useState("");
  const q = useDebounced(search);
  const [selected, setSelected] = useState([]);
  const [creating, setCreating] = useState(false);
  const bulk = useBulkLeads({ onSuccess: () => setSelected([]) });
  const { can } = useMyAccess();
  const [exporting, setExporting] = useState(false);

  const pipeline = pipelines.find((p) => p.id === pipelineId) ?? pipelines.find((p) => p.is_default) ?? pipelines[0];
  const params = useMemo(
    () => ({
      view,
      pipeline_id: pipeline?.id,
      stage_id: view === "list" ? stageId : undefined,
      owner_id: ownerId,
      source,
      tag_id: tagId,
      follow_up: followUp,
      q,
      page: view === "list" ? page : undefined,
      limit: 25,
      per_stage: 25,
    }),
    [view, pipeline?.id, stageId, ownerId, source, tagId, followUp, q, page],
  );
  const { data: result, isLoading } = useLeads(params, { enabled: !!pipeline });

  useEffect(() => setSelected([]), [params]);

  const leads = view === "list" ? result?.data ?? [] : [];
  const meta = result?.meta;
  const totalPages = meta ? Math.max(1, Math.ceil(meta.total / meta.limit)) : 1;
  // Same filters as the screen (all stages on the kanban), no paging.
  const exportCsv = async () => {
    setExporting(true);
    try {
      const { view: _view, page: _page, limit: _limit, per_stage: _perStage, ...filters } = params;
      await downloadLeadsCsv(filters);
    } catch (error) {
      toast.error(error.message);
    } finally {
      setExporting(false);
    }
  };
  const toggle = (id) => setSelected((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id]));

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-3xl font-bold tracking-tight">Leads</h2>
          <p className="text-sm text-muted-foreground">Enquiries from walk-ins, calls, forms, Facebook and Google.</p>
        </div>
        <div className="flex items-center gap-2">
          <div className="flex rounded-md border">
            <Button variant={view === "list" ? "secondary" : "ghost"} size="sm" onClick={() => setView("list")} aria-label="List view">
              <List className="h-4 w-4" />
            </Button>
            <Button variant={view === "kanban" ? "secondary" : "ghost"} size="sm" onClick={() => setView("kanban")} aria-label="Kanban view">
              <Kanban className="h-4 w-4" />
            </Button>
          </div>
          {can("leads.export") && (
            <Button variant="outline" onClick={exportCsv} disabled={exporting}>
              <Download className="mr-1 h-4 w-4" /> {exporting ? "Exporting…" : "Export"}
            </Button>
          )}
          <Button onClick={() => setCreating(true)}>
            <Plus className="mr-1 h-4 w-4" /> New lead
          </Button>
        </div>
      </div>

      {dueFollowUps.length > 0 && (
        <button
          type="button"
          onClick={() => setFollowUp(followUp === "overdue" ? null : "overdue")}
          className="w-full rounded-md border border-amber-500/30 bg-amber-500/10 px-4 py-2 text-left text-sm text-amber-700 dark:text-amber-300"
        >
          {dueFollowUps.length} follow-up{dueFollowUps.length > 1 ? "s" : ""} due today or overdue.{" "}
          <span className="underline">{followUp === "overdue" ? "Show all leads" : "Show them"}</span>
        </button>
      )}

      <div className="grid grid-cols-2 gap-2 md:grid-cols-4 lg:grid-cols-7">
        <div className="relative col-span-2">
          <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground/70" />
          <Input
            className="h-9 pl-8"
            placeholder="Search name, phone, email"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
          />
        </div>
        <SimpleSelect
          value={pipeline?.id}
          onChange={(v) => {
            setPipelineId(v);
            setStageId(null);
            setPage(1);
          }}
          options={pipelines.map((p) => ({ value: p.id, label: p.name }))}
          placeholder="Pipeline"
        />
        {view === "list" && (
          <SimpleSelect
            value={stageId}
            onChange={(v) => {
              setStageId(v);
              setPage(1);
            }}
            emptyLabel="All stages"
            options={(pipeline?.stages ?? []).map((s) => ({ value: s.id, label: s.name }))}
          />
        )}
        <SimpleSelect
          value={ownerId}
          onChange={(v) => {
            setOwnerId(v);
            setPage(1);
          }}
          emptyLabel="Any owner"
          options={[
            { value: "me", label: "My leads" },
            { value: "unassigned", label: "Unassigned" },
          ]}
        />
        <SimpleSelect
          value={source}
          onChange={(v) => {
            setSource(v);
            setPage(1);
          }}
          emptyLabel="Any source"
          options={LEAD_SOURCES.map((s) => ({ value: s, label: s }))}
        />
        <SimpleSelect
          value={tagId}
          onChange={(v) => {
            setTagId(v);
            setPage(1);
          }}
          emptyLabel="Any tag"
          options={tags.map((t) => ({ value: t.id, label: t.name }))}
        />
      </div>

      {selected.length > 0 && (
        <BulkBar
          count={selected.length}
          stages={pipeline?.stages ?? []}
          busy={bulk.isLoading}
          onAction={(body) => bulk.mutate({ ...body, lead_ids: selected })}
        />
      )}

      {view === "kanban" ? (
        <LeadKanban board={result?.data} loading={isLoading} />
      ) : (
        <div className="bg-card overflow-hidden rounded-xl border shadow-xs">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-10">
                  <Checkbox
                    aria-label="Select all"
                    checked={leads.length > 0 && selected.length === leads.length}
                    onCheckedChange={(c) => setSelected(c ? leads.map((l) => l.id) : [])}
                  />
                </TableHead>
                <TableHead>Name</TableHead>
                <TableHead>Contact</TableHead>
                <TableHead>Stage</TableHead>
                <TableHead>Owner</TableHead>
                <TableHead>Source</TableHead>
                <TableHead>Follow-up</TableHead>
                <TableHead>Created</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading && (
                <TableRow>
                  <TableCell colSpan={8} className="py-10 text-center text-sm text-muted-foreground">
                    Loading leads…
                  </TableCell>
                </TableRow>
              )}
              {!isLoading && leads.length === 0 && (
                <TableRow>
                  <TableCell colSpan={8} className="py-10 text-center text-sm text-muted-foreground">
                    No leads match these filters.
                  </TableCell>
                </TableRow>
              )}
              {leads.map((lead) => (
                <TableRow key={lead.id} className="cursor-pointer" onClick={() => router.push(`/leads/${lead.id}`)}>
                  <TableCell onClick={(e) => e.stopPropagation()}>
                    <Checkbox aria-label={`Select ${lead.full_name}`} checked={selected.includes(lead.id)} onCheckedChange={() => toggle(lead.id)} />
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center gap-2.5">
                      <EntityAvatar name={lead.full_name} size="md" />
                      <div className="min-w-0">
                        <Link href={`/leads/${lead.id}`} className="font-medium capitalize hover:underline" onClick={(e) => e.stopPropagation()}>
                          {lead.full_name}
                        </Link>
                        <TagChips tags={lead.tags} />
                      </div>
                    </div>
                  </TableCell>
                  <TableCell className="text-sm">
                    <div className="flex items-center gap-3">
                      <div className="min-w-0">
                        <div className="font-mono text-[13px] tabular-nums">{lead.phone ?? "—"}</div>
                        <div className="text-muted-foreground truncate text-xs">{lead.email}</div>
                      </div>
                      <ChannelActions phone={lead.phone} email={lead.email} className="ml-auto" />
                    </div>
                  </TableCell>
                  <TableCell>
                    <StagePill name={lead.stage_name} color={lead.stage_color} />
                  </TableCell>
                  <TableCell className="text-sm">
                    <span className="flex items-center gap-1.5">
                      <EntityAvatar name={lead.owner_name} size="xs" />
                      {lead.owner_name ?? <span className="text-muted-foreground/70">Unassigned</span>}
                    </span>
                  </TableCell>
                  <TableCell className="text-sm">{lead.source}</TableCell>
                  <TableCell className="text-sm">
                    {lead.next_follow_up_at ? (
                      <span className={new Date(lead.next_follow_up_at) < new Date() ? "font-medium text-red-600 dark:text-red-400" : ""}>
                        {formatDateTime(lead.next_follow_up_at)}
                      </span>
                    ) : (
                      "—"
                    )}
                  </TableCell>
                  <TableCell className="text-sm text-muted-foreground">{formatDateTime(lead.created_at)}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
          {meta && meta.total > meta.limit && (
            <div className="flex items-center justify-between border-t px-4 py-2 text-sm">
              <span>
                {meta.total} leads · page {page} of {totalPages}
              </span>
              <div className="flex gap-2">
                <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => setPage(page - 1)}>
                  Previous
                </Button>
                <Button variant="outline" size="sm" disabled={page >= totalPages} onClick={() => setPage(page + 1)}>
                  Next
                </Button>
              </div>
            </div>
          )}
        </div>
      )}

      <LeadFormDialog
        open={creating}
        onOpenChange={setCreating}
        defaultPipelineId={pipeline?.id}
        onSaved={(lead) => lead?.id && router.push(`/leads/${lead.id}`)}
      />
    </div>
  );
}

function BulkBar({ count, stages, busy, onAction }) {
  const [stageId, setStageId] = useState(null);
  const [ownerId, setOwnerId] = useState(null);
  const [tag, setTag] = useState("");
  return (
    <div className="flex flex-wrap items-center gap-2 rounded-md border bg-muted/50 p-2 text-sm">
      <span className="px-2 font-medium">{count} selected</span>
      <div className="w-48">
        <OwnerSelect value={ownerId} onChange={setOwnerId} emptyLabel="Assign to…" />
      </div>
      <Button size="sm" variant="outline" disabled={busy} onClick={() => onAction({ action: "assign", owner_id: ownerId })}>
        Assign
      </Button>
      <div className="w-48">
        <SimpleSelect value={stageId} onChange={setStageId} emptyValue={NONE} emptyLabel="Move to…" options={stages.map((s) => ({ value: s.id, label: s.name }))} />
      </div>
      <Button size="sm" variant="outline" disabled={busy || !stageId} onClick={() => onAction({ action: "move", stage_id: stageId })}>
        Move
      </Button>
      <Input className="h-9 w-36" placeholder="Tag" value={tag} onChange={(e) => setTag(e.target.value)} />
      <Button size="sm" variant="outline" disabled={busy || !tag.trim()} onClick={() => onAction({ action: "tag", tags: [tag.trim()] })}>
        Tag
      </Button>
      <Button
        size="sm"
        variant="destructive"
        disabled={busy}
        onClick={() => window.confirm(`Delete ${count} lead(s)?`) && onAction({ action: "delete" })}
      >
        Delete
      </Button>
    </div>
  );
}
