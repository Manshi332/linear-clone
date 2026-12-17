"use client";
import {
  DndContext,
  DragOverlay,
  PointerSensor,
  TouchSensor,
  useDraggable,
  useDroppable,
  useSensor,
  useSensors,
  type DragEndEvent,
  type DragStartEvent,
} from "@dnd-kit/core";
import Link from "next/link";
import { useState } from "react";
import { STATUSES, STATUS_BY_ID } from "@/lib/constants";
import { identifier, type IssueGroup } from "@/lib/model";
import { actions, useData, useUI } from "@/lib/store";
import type { Issue, StatusId, Workspace } from "@/lib/types";
import { Avatar, Icon, PriorityIcon, StatusIcon } from "./icons";
import { DueBadge, LabelPill } from "./IssueList";
import { cx } from "./ui";

function CardBody({ issue, ws, overlay = false }: { issue: Issue; ws: Workspace; overlay?: boolean }) {
  const assignee = ws.users.find((u) => u.id === issue.assigneeId);
  const labels = ws.labels.filter((l) => issue.labelIds.includes(l.id));
  const closed = STATUS_BY_ID[issue.status].closed;
  return (
    <div
      className={cx(
        "rounded-lg border border-line-strong bg-surface p-3 text-[13px] shadow-sm transition-colors",
        overlay ? "rotate-[1.5deg] shadow-pop" : "hover:border-fg-subtle/40",
      )}
    >
      <div className="flex items-center justify-between gap-2 text-[12px] text-fg-subtle">
        <span>{identifier(ws, issue)}</span>
        <Avatar user={assignee} size={18} />
      </div>
      <div className="mt-1.5 flex gap-2">
        <span className="mt-0.5">
          <StatusIcon status={issue.status} />
        </span>
        <p className={cx("line-clamp-3 leading-snug", closed ? "text-fg-muted" : "text-fg")}>{issue.title}</p>
      </div>
      <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
        <span className="inline-flex h-5 items-center rounded border border-line px-1">
          <PriorityIcon priority={issue.priority} size={12} />
        </span>
        {issue.dueDate && <DueBadge due={issue.dueDate} closed={closed} />}
        {labels.slice(0, 2).map((l) => (
          <LabelPill key={l.id} name={l.name} color={l.color} />
        ))}
      </div>
    </div>
  );
}

/** Time the last drag ended, so the click that follows a drop doesn't open the issue. */
let lastDragEnd = 0;

function DraggableCard({ issue, ws, focused }: { issue: Issue; ws: Workspace; focused: boolean }) {
  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({ id: issue.id });
  return (
    <Link
      ref={setNodeRef}
      href={`/issue/${identifier(ws, issue)}`}
      {...listeners}
      {...attributes}
      onClick={(e) => {
        if (Date.now() - lastDragEnd < 300) e.preventDefault();
      }}
      role="link"
      aria-roledescription="Draggable issue card"
      onMouseMove={() => useUI.getState().focusedId !== issue.id && useUI.getState().set({ focusedId: issue.id })}
      onFocus={() => useUI.getState().set({ focusedId: issue.id })}
      className={cx("block rounded-lg outline-none", isDragging && "opacity-30", focused && "ring-1 ring-accent")}
    >
      <CardBody issue={issue} ws={ws} />
    </Link>
  );
}

function Column({ group, ws, onAdd, focusedId }: { group: IssueGroup; ws: Workspace; onAdd: () => void; focusedId: string | null }) {
  const { setNodeRef, isOver } = useDroppable({ id: group.key });
  return (
    <section
      aria-label={`${group.title}, ${group.issues.length} issues`}
      className="flex w-[300px] shrink-0 snap-start flex-col rounded-lg md:w-[320px]"
    >
      <header className="flex h-10 items-center gap-2 px-2">
        {group.status && <StatusIcon status={group.status} />}
        <span className="font-medium text-fg">{group.title}</span>
        <span className="text-[12px] text-fg-subtle">{group.issues.length}</span>
        <button aria-label={`Add issue to ${group.title}`} onClick={onAdd} className="ml-auto rounded p-1 text-fg-subtle hover:bg-hover hover:text-fg">
          <Icon.Plus size={14} />
        </button>
      </header>
      <div
        ref={setNodeRef}
        className={cx(
          "flex min-h-[120px] flex-1 flex-col gap-2 overflow-y-auto rounded-lg p-1.5 pb-16 transition-colors",
          isOver ? "bg-accent-soft ring-1 ring-accent/50" : "bg-surface-2/40",
        )}
      >
        {group.issues.map((i) => (
          <DraggableCard key={i.id} issue={i} ws={ws} focused={focusedId === i.id} />
        ))}
        {group.issues.length === 0 && (
          <div className="flex flex-1 items-center justify-center rounded-md border border-dashed border-line py-6 text-[12px] text-fg-subtle">
            Drop issues here
          </div>
        )}
      </div>
    </section>
  );
}

export function IssueBoard({ issues, showCompleted, onAdd }: { issues: Issue[]; showCompleted: boolean; onAdd: (status: StatusId) => void }) {
  const ws = useData((s) => s.ws);
  const focusedId = useUI((s) => s.focusedId);
  const [dragId, setDragId] = useState<string | null>(null);
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 220, tolerance: 6 } }),
  );

  const columns: IssueGroup[] = STATUSES.filter((s) => showCompleted || !s.closed).map((s) => ({
    key: s.id,
    title: s.name,
    status: s.id,
    issues: issues.filter((i) => i.status === s.id),
  }));

  const onDragStart = (e: DragStartEvent) => setDragId(String(e.active.id));
  const onDragEnd = (e: DragEndEvent) => {
    setDragId(null);
    lastDragEnd = Date.now();
    const id = String(e.active.id);
    const to = e.over?.id as StatusId | undefined;
    if (!to || !ws.issues[id] || ws.issues[id].status === to) return;
    actions.update([id], { status: to }, `Move to ${STATUS_BY_ID[to].name}`);
  };

  const dragging = dragId ? ws.issues[dragId] : null;

  return (
    <DndContext sensors={sensors} onDragStart={onDragStart} onDragEnd={onDragEnd} onDragCancel={() => setDragId(null)}>
      <div className="flex min-h-0 flex-1 snap-x gap-3 overflow-x-auto p-3 md:p-4">
        {columns.map((c) => (
          <Column key={c.key} group={c} ws={ws} focusedId={focusedId} onAdd={() => onAdd(c.status!)} />
        ))}
      </div>
      <DragOverlay dropAnimation={{ duration: 160, easing: "cubic-bezier(0.2, 0.8, 0.2, 1)" }}>
        {dragging ? (
          <div className="w-[300px] md:w-[320px]">
            <CardBody issue={dragging} ws={ws} overlay />
          </div>
        ) : null}
      </DragOverlay>
    </DndContext>
  );
}
