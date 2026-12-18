"use client";
import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  useQueryState,
  useQueryStates,
  parseAsInteger,
  parseAsString,
} from "nuqs";
import {
  Download,
  Eye,
  MessageCircle,
  MoreHorizontal,
  Plus,
  Trash2,
} from "lucide-react";
import { toast } from "@/lib/toast";
import { downloadLeadsCsv } from "@/services/leads-module-service";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import DataTablePagination from "@/components/ui/table/data-table-pagination";
import {
  useMyAccess,
  useBulkLeads,
  useCustomFields,
  useDeleteLead,
  useDueFollowUps,
  useLeads,
  useOwners,
  usePipelines,
  useTags,
} from "@/hooks/use-leads-module";
import WhatsappNewConversationDialog from "@/features/whatsapp/components/whatsapp-new-conversation-dialog";
import { cn } from "@/lib/utils";
import LeadFormDialog from "./lead-form-dialog";
import LeadKanban from "./lead-kanban";
import LeadToolbar, { DEFAULT_COLUMNS, FilterChip } from "./lead-toolbar";
import EntityAvatar from "./design-system/entity-avatar";
import ChannelActions from "./design-system/channel-actions";
import {
  NONE,
  OwnerSelect,
  SimpleSelect,
  StagePill,
  TagChips,
  formatDate,
  formatDateTime,
  timeAgo,
} from "./shared";

const COLUMNS_KEY = "leads.columns";

function useDebounced(value, ms = 350) {
  const [v, setV] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setV(value), ms);
    return () => clearTimeout(t);
  }, [value, ms]);
  return v;
}

function useColumns() {
  const [columns, setColumns] = useState(DEFAULT_COLUMNS);
  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(COLUMNS_KEY) ?? "null");
      if (Array.isArray(saved)) setColumns(saved);
    } catch {
      // storage unavailable — keep the defaults
    }
  }, []);
  const update = (next) => {
    setColumns(next);
    try {
      localStorage.setItem(COLUMNS_KEY, JSON.stringify(next));
    } catch {
      // ignore
    }
  };
  return [columns, update];
}

const FILTER_KEYS = {
  pipeline_id: parseAsString,
  stage_id: parseAsString,
  owner_id: parseAsString,
  source: parseAsString,
  tag_id: parseAsString,
  follow_up: parseAsString,
  created_from: parseAsString,
  created_to: parseAsString,
  sort: parseAsString.withDefault("created_at"),
  order: parseAsString.withDefault("desc"),
};

// Leads list (BW Task's lead listing): quick tabs, toolbar with columns, sort
// and a Filters popover, active filter chips, then the table or the kanban.
export default function LeadsPage() {
  const router = useRouter();
  const { data: pipelines = [] } = usePipelines();
  const { data: tags = [] } = useTags();
  const { data: owners = [] } = useOwners();
  const { data: customFields = [] } = useCustomFields();
  const { data: dueFollowUps = [] } = useDueFollowUps();
  const { can } = useMyAccess();

  const [view, setView] = useQueryState(
    "view",
    parseAsString.withDefault("list"),
  );
  const [page, setPage] = useQueryState("page", parseAsInteger.withDefault(1));
  const [limit, setLimit] = useQueryState(
    "limit",
    parseAsInteger.withDefault(10),
  );
  const [urlFilters, setUrlFilters] = useQueryStates(FILTER_KEYS);
  const [cf, setCf] = useState({});
  const f = { ...urlFilters, cf };
  const setF = ({ cf: nextCf, ...patch }) => {
    if (nextCf !== undefined)
      setCf(Object.fromEntries(Object.entries(nextCf).filter(([, v]) => v)));
    if (Object.keys(patch).length) setUrlFilters(patch);
    setPage(1);
  };
  const [search, setSearch] = useState("");
  const q = useDebounced(search);
  const [columns, setColumns] = useColumns();
  const [selected, setSelected] = useState([]);
  const [creating, setCreating] = useState(false);
  const [waLead, setWaLead] = useState(null);
  const [exporting, setExporting] = useState(false);
  const bulk = useBulkLeads({ onSuccess: () => setSelected([]) });
  const remove = useDeleteLead();

  const pipeline =
    pipelines.find((p) => p.id === f.pipeline_id) ??
    pipelines.find((p) => p.is_default) ??
    pipelines[0];
  const stagesById = useMemo(
    () =>
      Object.fromEntries(
        pipelines.flatMap((p) => p.stages.map((s) => [s.id, s])),
      ),
    [pipelines],
  );
  const pipelinesById = useMemo(
    () => Object.fromEntries(pipelines.map((p) => [p.id, p])),
    [pipelines],
  );

  const filters = useMemo(
    () => ({
      pipeline_id: pipeline?.id,
      stage_id: view === "list" ? urlFilters.stage_id : undefined,
      owner_id: urlFilters.owner_id,
      source: urlFilters.source,
      tag_id: urlFilters.tag_id,
      follow_up: urlFilters.follow_up,
      created_from: urlFilters.created_from,
      created_to: urlFilters.created_to
        ? `${urlFilters.created_to}T23:59:59`
        : undefined,
      sort: urlFilters.sort,
      order: urlFilters.order,
      q,
      ...Object.fromEntries(
        Object.entries(cf).map(([k, v]) => [`cf[${k}]`, v]),
      ),
    }),
    [pipeline?.id, view, urlFilters, q, cf],
  );
  const params = useMemo(
    () => ({
      ...filters,
      view,
      page: view === "list" ? page : undefined,
      limit,
      per_stage: 25,
    }),
    [filters, view, page, limit],
  );
  const { data: result, isLoading } = useLeads(params, { enabled: !!pipeline });
  useEffect(() => setSelected([]), [params]);

  const leads = view === "list" ? result?.data ?? [] : [];
  const meta = result?.meta;

  // Chips for every active filter except the pipeline (always set).
  const ownerLabel = (id) =>
    id === "me"
      ? "My leads"
      : id === "unassigned"
        ? "Unassigned"
        : owners.find((o) => o.id === id)?.fullname ?? "Owner";
  const chips = [
    urlFilters.stage_id &&
      view === "list" && {
        key: "stage_id",
        label: `Stage: ${stagesById[urlFilters.stage_id]?.name ?? "…"}`,
      },
    urlFilters.owner_id && {
      key: "owner_id",
      label: `Owner: ${ownerLabel(urlFilters.owner_id)}`,
    },
    urlFilters.source && {
      key: "source",
      label: `Source: ${urlFilters.source}`,
    },
    urlFilters.tag_id && {
      key: "tag_id",
      label: `Tag: ${tags.find((t) => t.id === urlFilters.tag_id)?.name ?? "…"}`,
    },
    urlFilters.follow_up && {
      key: "follow_up",
      label: `Follow-up: ${urlFilters.follow_up}`,
    },
    urlFilters.created_from && {
      key: "created_from",
      label: `From ${formatDate(urlFilters.created_from)}`,
    },
    urlFilters.created_to && {
      key: "created_to",
      label: `To ${formatDate(urlFilters.created_to)}`,
    },
    ...Object.entries(cf).map(([k, v]) => ({
      key: `cf:${k}`,
      label: `${customFields.find((c) => c.key === k)?.label ?? k}: ${v}`,
    })),
  ].filter(Boolean);
  const removeChip = (key) =>
    key.startsWith("cf:")
      ? setF({ cf: { ...cf, [key.slice(3)]: undefined } })
      : setF({ [key]: null });
  const clearAll = () => {
    setSearch("");
    setF({
      cf: {},
      stage_id: null,
      owner_id: null,
      source: null,
      tag_id: null,
      follow_up: null,
      created_from: null,
      created_to: null,
    });
  };

  const exportCsv = async () => {
    setExporting(true);
    try {
      await downloadLeadsCsv(filters);
    } catch (error) {
      toast.error(error.message);
    } finally {
      setExporting(false);
    }
  };
  const toggle = (id) =>
    setSelected((s) =>
      s.includes(id) ? s.filter((x) => x !== id) : [...s, id],
    );
  const show = (key) => columns.includes(key);
  const colCount = 2 + columns.length + 1;

  const tabs = [
    { key: null, label: "All Leads" },
    { key: "me", label: "My Leads" },
    { key: "unassigned", label: "Unassigned" },
  ];

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-3xl font-bold tracking-tight">Leads</h2>
          <p className="text-muted-foreground text-sm">
            {meta?.total != null && view === "list"
              ? `${meta.total} leads in ${pipeline?.name}`
              : "Enquiries from walk-ins, calls, forms, Facebook and Google."}
          </p>
        </div>
        <div className="flex items-center gap-2">
          {can("leads.export") && (
            <Button variant="outline" onClick={exportCsv} disabled={exporting}>
              <Download className="size-4" />{" "}
              {exporting ? "Exporting…" : "Export"}
            </Button>
          )}
          <Button onClick={() => setCreating(true)}>
            <Plus className="size-4" /> Add lead
          </Button>
        </div>
      </div>

      <div className="flex items-center gap-1 border-b">
        {tabs.map((tab) => (
          <button
            key={tab.label}
            type="button"
            onClick={() => setF({ owner_id: tab.key })}
            className={cn(
              "relative -mb-px inline-flex h-9 items-center border-b-2 px-3 text-sm font-medium transition-colors",
              (urlFilters.owner_id ?? null) === tab.key
                ? "text-foreground border-primary"
                : "text-muted-foreground hover:text-foreground border-transparent",
            )}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {dueFollowUps.length > 0 && (
        <button
          type="button"
          onClick={() =>
            setF({
              follow_up: urlFilters.follow_up === "overdue" ? null : "overdue",
            })
          }
          className="w-full rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-2 text-left text-sm text-amber-700 dark:text-amber-300"
        >
          {dueFollowUps.length} follow-up{dueFollowUps.length > 1 ? "s" : ""}{" "}
          due today or overdue.{" "}
          <span className="underline">
            {urlFilters.follow_up === "overdue"
              ? "Show all leads"
              : "Show them"}
          </span>
        </button>
      )}

      <LeadToolbar
        f={{ ...f, pipeline_id: pipeline?.id }}
        setF={setF}
        view={view}
        setView={(v) => {
          setPage(1);
          setView(v);
        }}
        pipelines={pipelines}
        tags={tags}
        customFields={customFields}
        columns={columns}
        setColumns={setColumns}
        search={search}
        setSearch={(v) => {
          setSearch(v);
          setPage(1);
        }}
        activeCount={chips.length}
        onClear={clearAll}
      />

      {chips.length > 0 && (
        <div className="flex flex-wrap items-center gap-1.5">
          {chips.map((c) => (
            <FilterChip
              key={c.key}
              label={c.label}
              onRemove={() => removeChip(c.key)}
            />
          ))}
        </div>
      )}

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
        // Fills the height left on the page; rows scroll inside the card under a
        // pinned header, so the page itself never scrolls (as in BW Task).
        <div className="relative min-h-64 flex-1">
          <div className="bg-card absolute inset-0 overflow-hidden rounded-2xl border shadow-xs">
            <Table containerClassName="h-full">
              <TableHeader className="bg-popover sticky top-0 z-10 shadow-[inset_0_-1px_0_var(--border)]">
                <TableRow className="bg-muted/40 hover:bg-muted/40 [&>th]:whitespace-nowrap">
                  <TableHead className="w-10">
                    <Checkbox
                      aria-label="Select all"
                      checked={
                        leads.length > 0 && selected.length === leads.length
                      }
                      onCheckedChange={(c) =>
                        setSelected(c ? leads.map((l) => l.id) : [])
                      }
                    />
                  </TableHead>
                  <TableHead>Lead</TableHead>
                  {show("owner") && <TableHead>Owner</TableHead>}
                  {show("contact") && <TableHead>Contact</TableHead>}
                  {show("email") && <TableHead>Email</TableHead>}
                  {show("pipeline") && <TableHead>Pipeline</TableHead>}
                  {show("stage") && <TableHead>Stage</TableHead>}
                  {show("win") && (
                    <TableHead className="text-right">Win %</TableHead>
                  )}
                  {show("source") && <TableHead>Source</TableHead>}
                  {show("follow_up") && <TableHead>Follow-up</TableHead>}
                  {show("created") && <TableHead>Created</TableHead>}
                  {show("updated") && <TableHead>Updated</TableHead>}
                  <TableHead className="w-10" />
                </TableRow>
              </TableHeader>
              <TableBody>
                {isLoading && (
                  <TableRow>
                    <TableCell
                      colSpan={colCount}
                      className="text-muted-foreground py-10 text-center text-sm"
                    >
                      Loading leads…
                    </TableCell>
                  </TableRow>
                )}
                {!isLoading && leads.length === 0 && (
                  <TableRow>
                    <TableCell
                      colSpan={colCount}
                      className="text-muted-foreground py-10 text-center text-sm"
                    >
                      No leads match these filters.
                    </TableCell>
                  </TableRow>
                )}
                {leads.map((lead) => {
                  const stage = stagesById[lead.stage_id];
                  return (
                    <TableRow
                      key={lead.id}
                      className="cursor-pointer"
                      onClick={() => router.push(`/leads/${lead.id}`)}
                    >
                      <TableCell onClick={(e) => e.stopPropagation()}>
                        <Checkbox
                          aria-label={`Select ${lead.full_name}`}
                          checked={selected.includes(lead.id)}
                          onCheckedChange={() => toggle(lead.id)}
                        />
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2.5">
                          <EntityAvatar name={lead.full_name} size="md" />
                          <div className="min-w-0">
                            <Link
                              href={`/leads/${lead.id}`}
                              className="block font-medium whitespace-nowrap capitalize hover:underline"
                              onClick={(e) => e.stopPropagation()}
                            >
                              {lead.full_name}
                            </Link>
                            <div className="mt-0.5">
                              <TagChips tags={lead.tags} max={2} />
                            </div>
                          </div>
                        </div>
                      </TableCell>
                      {show("owner") && (
                        <TableCell className="text-sm">
                          <span className="flex items-center gap-1.5 whitespace-nowrap">
                            <EntityAvatar name={lead.owner_name} size="xs" />
                            {lead.owner_name ?? (
                              <span className="text-muted-foreground/70">
                                Unassigned
                              </span>
                            )}
                          </span>
                        </TableCell>
                      )}
                      {show("contact") && (
                        <TableCell
                          className="text-sm"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <div className="flex items-center gap-3">
                            <span className="font-mono text-[13px] whitespace-nowrap tabular-nums">
                              {lead.phone ?? "—"}
                            </span>
                            <ChannelActions
                              phone={lead.phone}
                              email={lead.email}
                              className="ml-auto"
                            />
                          </div>
                        </TableCell>
                      )}
                      {show("email") && (
                        <TableCell className="text-muted-foreground max-w-48 truncate text-sm">
                          {lead.email ?? "—"}
                        </TableCell>
                      )}
                      {show("pipeline") && (
                        <TableCell>
                          <span className="bg-muted rounded-md border px-2 py-0.5 text-xs font-medium whitespace-nowrap">
                            {pipelinesById[lead.pipeline_id]?.name ?? "—"}
                          </span>
                        </TableCell>
                      )}
                      {show("stage") && (
                        <TableCell>
                          <StagePill
                            name={lead.stage_name}
                            color={lead.stage_color}
                          />
                        </TableCell>
                      )}
                      {show("win") && (
                        <TableCell className="text-right text-sm tabular-nums">
                          {stage?.probability != null
                            ? `${stage.probability}%`
                            : "—"}
                        </TableCell>
                      )}
                      {show("source") && (
                        <TableCell className="text-sm">
                          {lead.source ?? "—"}
                        </TableCell>
                      )}
                      {show("follow_up") && (
                        <TableCell className="text-sm whitespace-nowrap">
                          {lead.next_follow_up_at ? (
                            <span
                              className={
                                new Date(lead.next_follow_up_at) < new Date()
                                  ? "font-medium text-red-600 dark:text-red-400"
                                  : ""
                              }
                            >
                              {formatDateTime(lead.next_follow_up_at)}
                            </span>
                          ) : (
                            "—"
                          )}
                        </TableCell>
                      )}
                      {show("created") && (
                        <TableCell className="text-muted-foreground text-sm whitespace-nowrap">
                          {formatDate(lead.created_at)}
                        </TableCell>
                      )}
                      {show("updated") && (
                        <TableCell className="text-muted-foreground text-sm whitespace-nowrap">
                          {timeAgo(lead.updated_at)}
                        </TableCell>
                      )}
                      <TableCell onClick={(e) => e.stopPropagation()}>
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button
                              variant="ghost"
                              size="icon"
                              className="size-8"
                              aria-label={`Actions for ${lead.full_name}`}
                            >
                              <MoreHorizontal className="size-4" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            <DropdownMenuItem asChild>
                              <Link href={`/leads/${lead.id}`}>
                                <Eye className="size-4" /> View
                              </Link>
                            </DropdownMenuItem>
                            {lead.phone && can("whatsapp.use") && (
                              <DropdownMenuItem onClick={() => setWaLead(lead)}>
                                <MessageCircle className="size-4" /> Send
                                WhatsApp
                              </DropdownMenuItem>
                            )}
                            {can("leads.delete") && (
                              <>
                                <DropdownMenuSeparator />
                                <DropdownMenuItem
                                  className="text-destructive"
                                  onClick={() =>
                                    window.confirm(
                                      `Delete ${lead.full_name}?`,
                                    ) && remove.mutate(lead.id)
                                  }
                                >
                                  <Trash2 className="size-4" /> Delete
                                </DropdownMenuItem>
                              </>
                            )}
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>
        </div>
      )}
      {view !== "kanban" && meta && (
        <DataTablePagination
          page={page}
          pageSize={limit}
          totalItems={meta.total}
          onPageChange={setPage}
          onPageSizeChange={(size) => {
            setPage(1);
            setLimit(size);
          }}
        />
      )}

      <LeadFormDialog
        open={creating}
        onOpenChange={setCreating}
        defaultPipelineId={pipeline?.id}
        onSaved={(lead) => lead?.id && router.push(`/leads/${lead.id}`)}
      />
      <WhatsappNewConversationDialog
        open={!!waLead}
        onOpenChange={(o) => !o && setWaLead(null)}
        initialLead={waLead}
        onStarted={(c) => router.push(`/whatsapp?c=${c.id}`)}
      />
    </div>
  );
}

function BulkBar({ count, stages, busy, onAction }) {
  const [stageId, setStageId] = useState(null);
  const [ownerId, setOwnerId] = useState(null);
  const [tag, setTag] = useState("");
  return (
    <div className="bg-muted/50 flex flex-wrap items-center gap-2 rounded-xl border p-2 text-sm">
      <span className="px-2 font-medium">{count} selected</span>
      <div className="w-48">
        <OwnerSelect
          value={ownerId}
          onChange={setOwnerId}
          emptyLabel="Assign to…"
        />
      </div>
      <Button
        size="sm"
        variant="outline"
        disabled={busy}
        onClick={() => onAction({ action: "assign", owner_id: ownerId })}
      >
        Assign
      </Button>
      <div className="w-48">
        <SimpleSelect
          value={stageId}
          onChange={setStageId}
          emptyValue={NONE}
          emptyLabel="Move to…"
          options={stages.map((s) => ({ value: s.id, label: s.name }))}
        />
      </div>
      <Button
        size="sm"
        variant="outline"
        disabled={busy || !stageId}
        onClick={() => onAction({ action: "move", stage_id: stageId })}
      >
        Move
      </Button>
      <Input
        className="h-9 w-36"
        placeholder="Tag"
        value={tag}
        onChange={(e) => setTag(e.target.value)}
      />
      <Button
        size="sm"
        variant="outline"
        disabled={busy || !tag.trim()}
        onClick={() => onAction({ action: "tag", tags: [tag.trim()] })}
      >
        Tag
      </Button>
      <Button
        size="sm"
        variant="destructive"
        disabled={busy}
        onClick={() =>
          window.confirm(`Delete ${count} lead(s)?`) &&
          onAction({ action: "delete" })
        }
      >
        Delete
      </Button>
    </div>
  );
}
