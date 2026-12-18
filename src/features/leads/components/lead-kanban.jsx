"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  DndContext,
  PointerSensor,
  KeyboardSensor,
  closestCorners,
  useDraggable,
  useDroppable,
  useSensor,
  useSensors,
} from "@dnd-kit/core";
import { CSS } from "@dnd-kit/utilities";
import { useMoveLead } from "@/hooks/use-leads-module";
import { CalendarClock, ChevronLeft, ChevronRight } from "lucide-react";
import { TagChips, formatDateTime, timeAgo } from "./shared";
import EntityAvatar from "./design-system/entity-avatar";
import ChannelActions from "./design-system/channel-actions";
import { cn } from "@/lib/utils";

// Drag a card to another column to move the lead. The board updates at once
// and snaps back if the server refuses (e.g. required fields missing).
export default function LeadKanban({ board, loading }) {
  const [columns, setColumns] = useState([]);
  const move = useMoveLead();
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor),
  );

  useEffect(() => setColumns(board?.stages ?? []), [board]);

  // Edge fades and arrow buttons appear when the board scrolls sideways.
  const scroller = useRef(null);
  const [edges, setEdges] = useState({ left: false, right: false });
  const measure = useCallback(() => {
    const el = scroller.current;
    if (!el) return;
    setEdges({ left: el.scrollLeft > 4, right: el.scrollLeft + el.clientWidth < el.scrollWidth - 4 });
  }, []);
  useEffect(() => {
    measure();
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, [measure, columns]);
  const scrollBy = (dir) => scroller.current?.scrollBy({ left: dir * 320, behavior: "smooth" });

  const onDragEnd = ({ active, over }) => {
    if (!over) return;
    const from = columns.find((c) => c.leads.some((l) => l.id === active.id));
    const to = columns.find((c) => c.id === over.id);
    if (!from || !to || from.id === to.id) return;
    const lead = from.leads.find((l) => l.id === active.id);
    const previous = columns;
    setColumns((cols) =>
      cols.map((c) =>
        c.id === from.id
          ? { ...c, total: c.total - 1, leads: c.leads.filter((l) => l.id !== lead.id) }
          : c.id === to.id
            ? { ...c, total: c.total + 1, leads: [lead, ...c.leads] }
            : c,
      ),
    );
    move.mutate({ id: lead.id, stage_id: to.id }, { onError: () => setColumns(previous) });
  };

  if (loading) return <p className="py-10 text-center text-sm text-muted-foreground">Loading board…</p>;

  return (
    <DndContext sensors={sensors} collisionDetection={closestCorners} onDragEnd={onDragEnd}>
      {/* Fills the height left on the page (like the table view); columns stretch
          to it and each scrolls its own cards, so the last card is always reachable. */}
      <div className="relative flex min-h-64 flex-1 flex-col">
        <div ref={scroller} onScroll={measure} className="no-scrollbar flex min-h-0 flex-1 gap-3 overflow-x-auto pb-4">
          {columns.map((column) => (
            <Column key={column.id} column={column} />
          ))}
        </div>
        {edges.left && (
          <>
            <div className="from-background pointer-events-none absolute inset-y-0 left-0 w-12 bg-gradient-to-r to-transparent" />
            <EdgeButton side="left" onClick={() => scrollBy(-1)} />
          </>
        )}
        {edges.right && (
          <>
            <div className="from-background pointer-events-none absolute inset-y-0 right-0 w-12 bg-gradient-to-l to-transparent" />
            <EdgeButton side="right" onClick={() => scrollBy(1)} />
          </>
        )}
      </div>
    </DndContext>
  );
}

function EdgeButton({ side, onClick }) {
  const Icon = side === "left" ? ChevronLeft : ChevronRight;
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={side === "left" ? "Scroll left" : "Scroll right"}
      className={cn(
        "bg-card hover:bg-muted absolute top-6 z-10 flex size-8 items-center justify-center rounded-full border shadow-md",
        side === "left" ? "left-1" : "right-1",
      )}
    >
      <Icon className="size-4" />
    </button>
  );
}

// Column: stage colour dot, name, count chip and probability (BW Task's
// kanban column); highlights while a card is dragged over it.
function Column({ column }) {
  const { setNodeRef, isOver } = useDroppable({ id: column.id });
  return (
    <div
      ref={setNodeRef}
      className={cn(
        "flex w-76 shrink-0 flex-col overflow-hidden rounded-xl border transition-colors",
        isOver ? "border-primary/50 bg-primary/5" : "border-border/70",
      )}
    >
      <div className="bg-card/60 border-b px-3 py-2.5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex min-w-0 items-center gap-1.5">
            <span className="size-2 shrink-0 rounded-full" style={{ backgroundColor: column.color }} aria-hidden />
            <h3 className="truncate text-sm font-semibold">{column.name}</h3>
          </div>
          <span className="bg-background/80 text-muted-foreground shrink-0 rounded-full border px-1.5 py-0.5 text-[10px] font-semibold tabular-nums">
            {column.total}
          </span>
        </div>
        {column.probability ? (
          <p className="text-muted-foreground mt-1 text-[11px] font-medium">{column.probability}% win likelihood</p>
        ) : null}
      </div>
      <div className="no-scrollbar flex min-h-24 flex-1 flex-col gap-2 overflow-y-auto p-2">
        {column.leads.map((lead) => (
          <Card key={lead.id} lead={lead} />
        ))}
        {column.total > column.leads.length && (
          <Link
            href={`/leads?view=list&stage_id=${column.id}`}
            className="text-muted-foreground hover:text-foreground py-1 text-center text-xs underline-offset-4 hover:underline"
          >
            {column.total - column.leads.length} more in list view
          </Link>
        )}
        {!column.leads.length && <p className="text-muted-foreground/70 py-6 text-center text-xs">No leads</p>}
      </div>
    </div>
  );
}

// Card: identity, contact, channel buttons, source and tags, then owner and
// last activity (BW Task's kanban card).
function Card({ lead }) {
  const { attributes, listeners, setNodeRef, transform, isDragging } = useDraggable({ id: lead.id });
  const overdue = lead.next_follow_up_at && new Date(lead.next_follow_up_at) < new Date();
  return (
    <div
      ref={setNodeRef}
      {...attributes}
      {...listeners}
      style={{ transform: CSS.Translate.toString(transform) }}
      className={cn(
        "bg-card group shrink-0 cursor-grab overflow-hidden rounded-lg border shadow-xs transition-all active:cursor-grabbing",
        "hover:border-foreground/15 hover:shadow-sm",
        isDragging && "z-10 rotate-1 shadow-lg",
      )}
    >
      <div className="space-y-2.5 p-3">
        <div className="flex items-start justify-between gap-2">
          <Link
            href={`/leads/${lead.id}`}
            className="min-w-0 truncate text-sm leading-tight font-semibold capitalize hover:underline"
            onPointerDown={(e) => e.stopPropagation()}
          >
            {lead.full_name}
          </Link>
          {lead.duplicate_of_id && (
            <span className="shrink-0 rounded border border-amber-500/30 bg-amber-500/10 px-1.5 text-[10px] font-medium text-amber-700 dark:text-amber-300">
              Duplicate?
            </span>
          )}
        </div>
        <div className="flex items-end justify-between gap-2">
          <div className="text-muted-foreground flex min-w-0 flex-col gap-0.5 text-xs">
            {lead.phone && <span className="font-mono tabular-nums">{lead.phone}</span>}
            {lead.email && <span className="truncate">{lead.email}</span>}
          </div>
          <ChannelActions phone={lead.phone} email={lead.email} />
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          {lead.source && (
            <span className="bg-muted text-foreground inline-flex items-center gap-1 rounded border px-1.5 py-0.5 text-[10.5px] font-medium">
              <span className="size-1.5 rounded-full bg-current opacity-60" aria-hidden />
              {lead.source}
            </span>
          )}
          <TagChips tags={lead.tags} />
        </div>
        {lead.next_follow_up_at && (
          <p className={cn("flex items-center gap-1 text-[11px]", overdue ? "text-red-600 dark:text-red-400" : "text-muted-foreground")}>
            <CalendarClock className="size-3" aria-hidden />
            {overdue ? "Overdue · " : "Follow up · "}
            {formatDateTime(lead.next_follow_up_at)}
          </p>
        )}
        <div className="flex items-center justify-between border-t pt-2.5">
          <div className="flex min-w-0 items-center gap-1.5">
            <EntityAvatar name={lead.owner_name} size="xs" />
            <span className="text-muted-foreground truncate text-[11px]">{lead.owner_name ?? "Unassigned"}</span>
          </div>
          <span className="text-muted-foreground shrink-0 text-[10px]">{timeAgo(lead.last_activity_at ?? lead.created_at)}</span>
        </div>
      </div>
    </div>
  );
}
