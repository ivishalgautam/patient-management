"use client";
import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Archive, MoreHorizontal, Pencil, Plus, RotateCcw, Star, Trash2, Workflow } from "lucide-react";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { useArchivePipeline, useDeletePipeline, usePipelines, useSetDefaultPipeline } from "@/hooks/use-leads-module";
import { formatDate } from "@/features/leads/components/shared";
import { cn } from "@/lib/utils";

// Pipelines table (BW Task's pipeline listing): name, stages, leads,
// primary flag and row actions.
export default function PipelineList() {
  const router = useRouter();
  const [showArchived, setShowArchived] = useState(false);
  const { data: pipelines = [], isLoading } = usePipelines({ include_archived: showArchived || undefined });
  const setDefault = useSetDefaultPipeline();
  const archive = useArchivePipeline();
  const remove = useDeletePipeline();

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-3xl font-bold tracking-tight">Pipelines</h2>
          <p className="text-muted-foreground text-sm">The stages leads move through, from enquiry to treatment.</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={() => setShowArchived((v) => !v)}>
            {showArchived ? "Hide archived" : "Show archived"}
          </Button>
          <Button asChild>
            <Link href="/pipelines/new">
              <Plus className="size-4" /> New pipeline
            </Link>
          </Button>
        </div>
      </div>

      <div className="bg-card overflow-hidden rounded-2xl border shadow-xs">
        <table className="w-full text-sm">
          <thead className="bg-muted/40 text-muted-foreground text-xs">
            <tr className="[&>th]:px-4 [&>th]:py-2.5 [&>th]:text-left [&>th]:font-medium">
              <th>Pipeline</th>
              <th>Stages</th>
              <th className="!text-right">Leads</th>
              <th>Created</th>
              <th className="w-10" />
            </tr>
          </thead>
          <tbody className="divide-y">
            {isLoading ? (
              <tr>
                <td colSpan={5} className="text-muted-foreground p-8 text-center">
                  Loading…
                </td>
              </tr>
            ) : !pipelines.length ? (
              <tr>
                <td colSpan={5} className="text-muted-foreground p-10 text-center">
                  <Workflow className="mx-auto mb-2 size-8 opacity-40" /> No pipelines yet
                </td>
              </tr>
            ) : (
              pipelines.map((p) => (
                <tr
                  key={p.id}
                  className={cn("hover:bg-muted/40 cursor-pointer [&>td]:px-4 [&>td]:py-3", p.archived_at && "opacity-60")}
                  onClick={() => router.push(`/pipelines/${p.id}`)}
                >
                  <td>
                    <div className="flex items-center gap-2">
                      <span className="font-medium">{p.name}</span>
                      {p.is_default && (
                        <span className="inline-flex items-center gap-1 rounded-full border border-amber-500/30 bg-amber-500/10 px-2 py-0.5 text-[11px] font-medium text-amber-700 dark:text-amber-300">
                          <Star className="size-3 fill-current" /> Primary
                        </span>
                      )}
                      {p.archived_at && <span className="bg-muted rounded-full border px-2 py-0.5 text-[11px]">Archived</span>}
                    </div>
                  </td>
                  <td>
                    <div className="flex items-center gap-2">
                      <div className="flex -space-x-1">
                        {p.stages.map((s) => (
                          <span key={s.id} title={s.name} className="ring-card size-3 rounded-full ring-2" style={{ background: s.color }} />
                        ))}
                      </div>
                      <span className="text-muted-foreground text-xs">{p.stages.length} stages</span>
                    </div>
                  </td>
                  <td className="text-right tabular-nums">{p.lead_count}</td>
                  <td className="text-muted-foreground text-xs whitespace-nowrap">{formatDate(p.created_at)}</td>
                  <td onClick={(e) => e.stopPropagation()}>
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="ghost" size="icon" className="size-8" aria-label={`Actions for ${p.name}`}>
                          <MoreHorizontal className="size-4" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuItem asChild>
                          <Link href={`/pipelines/${p.id}`}>
                            <Pencil className="size-4" /> Edit
                          </Link>
                        </DropdownMenuItem>
                        {!p.is_default && !p.archived_at && (
                          <DropdownMenuItem onClick={() => setDefault.mutate(p.id)}>
                            <Star className="size-4" /> Set as primary
                          </DropdownMenuItem>
                        )}
                        {!p.is_default && (
                          <DropdownMenuItem onClick={() => archive.mutate({ id: p.id, archived: !p.archived_at })}>
                            {p.archived_at ? <RotateCcw className="size-4" /> : <Archive className="size-4" />}
                            {p.archived_at ? "Restore" : "Archive"}
                          </DropdownMenuItem>
                        )}
                        {!p.is_default && (
                          <>
                            <DropdownMenuSeparator />
                            <DropdownMenuItem
                              className="text-destructive"
                              onClick={() => window.confirm(`Delete "${p.name}"? Pipelines with leads can only be archived.`) && remove.mutate(p.id)}
                            >
                              <Trash2 className="size-4" /> Delete
                            </DropdownMenuItem>
                          </>
                        )}
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
