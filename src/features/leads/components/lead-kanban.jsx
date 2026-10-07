"use client";
import { useEffect, useState } from "react";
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
import { TagChips, formatDateTime } from "./shared";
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

  if (loading) return <p className="py-10 text-center text-sm text-gray-500">Loading board…</p>;

  return (
    <DndContext sensors={sensors} collisionDetection={closestCorners} onDragEnd={onDragEnd}>
      <div className="flex gap-3 overflow-x-auto pb-4">
        {columns.map((column) => (
          <Column key={column.id} column={column} />
        ))}
      </div>
    </DndContext>
  );
}

function Column({ column }) {
  const { setNodeRef, isOver } = useDroppable({ id: column.id });
  return (
    <div
      ref={setNodeRef}
      className={cn("flex w-72 shrink-0 flex-col rounded-lg border bg-gray-50", isOver && "ring-2 ring-primary/40")}
    >
      <div className="flex items-center justify-between border-b px-3 py-2" style={{ borderTop: `3px solid ${column.color}` }}>
        <span className="text-sm font-semibold">{column.name}</span>
        <span className="rounded bg-white px-1.5 text-xs text-gray-600">
          {column.total}
          {column.probability ? ` · ${column.probability}%` : ""}
        </span>
      </div>
      <div className="flex min-h-24 flex-col gap-2 p-2">
        {column.leads.map((lead) => (
          <Card key={lead.id} lead={lead} />
        ))}
        {column.total > column.leads.length && (
          <Link href={`/leads?view=list&stage_id=${column.id}`} className="text-center text-xs text-gray-500 underline">
            {column.total - column.leads.length} more in list view
          </Link>
        )}
      </div>
    </div>
  );
}

function Card({ lead }) {
  const { attributes, listeners, setNodeRef, transform, isDragging } = useDraggable({ id: lead.id });
  return (
    <div
      ref={setNodeRef}
      {...attributes}
      {...listeners}
      style={{ transform: CSS.Translate.toString(transform) }}
      className={cn("cursor-grab rounded-md border bg-white p-2.5 shadow-sm", isDragging && "z-10 opacity-80 shadow-lg")}
    >
      <Link href={`/leads/${lead.id}`} className="block text-sm font-medium hover:underline" onPointerDown={(e) => e.stopPropagation()}>
        {lead.full_name}
      </Link>
      <div className="text-xs text-gray-500">{lead.phone ?? lead.email}</div>
      <div className="mt-1 flex items-center justify-between text-[11px] text-gray-500">
        <span>{lead.source}</span>
        <span>{lead.owner_name ?? "Unassigned"}</span>
      </div>
      {lead.next_follow_up_at && (
        <div className={cn("mt-1 text-[11px]", new Date(lead.next_follow_up_at) < new Date() ? "text-red-600" : "text-gray-500")}>
          Follow up {formatDateTime(lead.next_follow_up_at)}
        </div>
      )}
      <div className="mt-1">
        <TagChips tags={lead.tags} />
      </div>
    </div>
  );
}
