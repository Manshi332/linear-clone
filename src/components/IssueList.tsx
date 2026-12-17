"use client";
import Link from "next/link";
import { memo, useMemo } from "react";
import { STATUS_BY_ID } from "@/lib/constants";
import { dueState, formatDue, identifier, subIssues, type IssueGroup } from "@/lib/model";
import { useData, useUI } from "@/lib/store";
import type { Issue, Workspace } from "@/lib/types";
import { Avatar, Icon, PriorityIcon, StatusIcon } from "./icons";
import { cx } from "./ui";

export function DueBadge({ due, closed }: { due: string; closed: boolean }) {
  const st = dueState(due);
  return (
    <span
      className={cx(
        "inline-flex h-5 items-center gap-1 rounded-full border px-1.5 text-[11px]",
        closed ? "border-line text-fg-subtle" : st === "overdue" ? "border-danger/40 text-danger" : st === "today" || st === "soon" ? "border-warning/40 text-warning" : "border-line text-fg-muted",
      )}
      title={st === "overdue" && !closed ? `Overdue · ${due}` : `Due ${due}`}
    >
      <Icon.Calendar size={11} />
      {formatDue(due)}
    </span>
  );
}

export function LabelPill({ name, color }: { name: string; color: string }) {
  return (
    <span className="inline-flex h-5 max-w-[120px] items-center gap-1.5 rounded-full border border-line px-2 text-[11px] text-fg-muted">
      <span className="h-2 w-2 shrink-0 rounded-full" style={{ background: color }} />
      <span className="truncate">{name}</span>
    </span>
  );
}

const IssueRow = memo(function IssueRow({
  issue,
  ws,
  focused,
  selected,
}: {
  issue: Issue;
  ws: Workspace;
  focused: boolean;
  selected: boolean;
}) {
  const ident = identifier(ws, issue);
  const assignee = ws.users.find((u) => u.id === issue.assigneeId);
  const project = ws.projects.find((p) => p.id === issue.projectId);
  const labels = ws.labels.filter((l) => issue.labelIds.includes(l.id));
  const subs = subIssues(ws, issue.id);
  const closed = STATUS_BY_ID[issue.status].closed;
  const ui = useUI.getState();
  const menu = (kind: "status" | "priority" | "assignee") => (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    const sel = useUI.getState().selectedIds;
    ui.openMenu(kind, { type: "issues", ids: sel.includes(issue.id) ? sel : [issue.id] });
  };

  return (
    <Link
      href={`/issue/${ident}`}
      id={`row-${issue.id}`}
      data-issue-row
      role="row"
      aria-selected={selected}
      onMouseMove={() => {
        if (useUI.getState().focusedId !== issue.id) ui.set({ focusedId: issue.id });
      }}
      onFocus={() => ui.set({ focusedId: issue.id })}
      className={cx(
        "group relative flex h-11 items-center gap-2 border-b border-line/60 pl-2 pr-3 text-[13px] outline-none md:h-10 md:pl-3",
        selected ? "bg-accent-soft" : focused ? "bg-hover" : "",
      )}
    >
      {focused && <span className="absolute inset-y-0 left-0 w-0.5 bg-accent" aria-hidden />}
      <span
        role="checkbox"
        aria-checked={selected}
        aria-label={`Select ${ident}`}
        onClick={(e) => {
          e.preventDefault();
          e.stopPropagation();
          ui.toggleSelected(issue.id);
        }}
        className={cx(
          "hidden h-3.5 w-3.5 shrink-0 cursor-pointer items-center justify-center rounded-[4px] border md:flex",
          selected ? "border-accent bg-accent text-white" : "border-line-strong opacity-0 group-hover:opacity-100",
          focused && !selected && "opacity-100",
        )}
      >
        {selected && <Icon.Check size={10} />}
      </span>
      <button aria-label="Set priority" onClick={menu("priority")} className="rounded p-0.5 hover:bg-active">
        <PriorityIcon priority={issue.priority} />
      </button>
      <span className="hidden w-[58px] shrink-0 text-[12px] text-fg-subtle sm:inline">{ident}</span>
      <button aria-label="Change status" onClick={menu("status")} className="rounded p-0.5 hover:bg-active">
        <StatusIcon status={issue.status} />
      </button>
      <span className={cx("min-w-0 flex-1 truncate", closed ? "text-fg-muted" : "text-fg")}>{issue.title}</span>
      {subs.length > 0 && (
        <span className="hidden shrink-0 items-center gap-1 text-[11px] text-fg-subtle sm:flex" title="Sub-issues done">
          <Icon.Layers size={12} />
          {subs.filter((s) => s.status === "done").length}/{subs.length}
        </span>
      )}
      <span className="hidden shrink-0 items-center gap-1 lg:flex">
        {labels.slice(0, 2).map((l) => (
          <LabelPill key={l.id} name={l.name} color={l.color} />
        ))}
        {labels.length > 2 && <span className="text-[11px] text-fg-subtle">+{labels.length - 2}</span>}
      </span>
      {project && (
        <span className="hidden max-w-[150px] shrink-0 items-center gap-1 truncate rounded-full border border-line px-2 text-[11px] leading-5 text-fg-muted xl:flex">
          <Icon.Box size={11} />
          <span className="truncate">{project.name}</span>
        </span>
      )}
      {issue.dueDate && (
        <span className="hidden shrink-0 sm:inline-flex">
          <DueBadge due={issue.dueDate} closed={closed} />
        </span>
      )}
      <span className="hidden w-[52px] shrink-0 text-right text-[11px] text-fg-subtle lg:inline">
        {new Date(issue.createdAt).toLocaleDateString("en-US", { month: "short", day: "numeric" })}
      </span>
      <button aria-label={assignee ? `Assigned to ${assignee.name}` : "Assign"} onClick={menu("assignee")} className="rounded-full hover:ring-2 hover:ring-line-strong">
        <Avatar user={assignee} />
      </button>
    </Link>
  );
});

function GroupHeader({
  group,
  collapsed,
  onToggle,
  onAdd,
  ws,
}: {
  group: IssueGroup;
  collapsed: boolean;
  onToggle: () => void;
  onAdd: () => void;
  ws: Workspace;
}) {
  const user = ws.users.find((u) => u.id === group.key);
  return (
    <div className="sticky top-0 z-10 flex h-9 items-center gap-2 border-b border-line bg-surface-2/80 px-3 backdrop-blur md:px-4">
      <button onClick={onToggle} aria-expanded={!collapsed} className="flex min-w-0 flex-1 items-center gap-2 text-left">
        <Icon.ChevronDown size={12} className={cx("text-fg-subtle transition-transform", collapsed && "-rotate-90")} />
        {group.status && <StatusIcon status={group.status} />}
        {group.priority !== undefined && <PriorityIcon priority={group.priority} />}
        {user && <Avatar user={user} size={16} />}
        <span className="truncate text-[13px] font-medium text-fg">{group.title}</span>
        <span className="text-[12px] text-fg-subtle">{group.issues.length}</span>
      </button>
      <button aria-label={`Create issue in ${group.title}`} onClick={onAdd} className="rounded p-1 text-fg-subtle hover:bg-hover hover:text-fg">
        <Icon.Plus size={14} />
      </button>
    </div>
  );
}

export function IssueList({
  groups,
  collapsed,
  setCollapsed,
  onAdd,
}: {
  groups: IssueGroup[];
  collapsed: Record<string, boolean>;
  setCollapsed: (key: string) => void;
  onAdd: (g: IssueGroup) => void;
}) {
  const ws = useData((s) => s.ws);
  const focusedId = useUI((s) => s.focusedId);
  const selectedIds = useUI((s) => s.selectedIds);
  const sel = useMemo(() => new Set(selectedIds), [selectedIds]);

  return (
    <div role="grid" aria-label="Issues" aria-multiselectable="true" className="min-h-0 flex-1 overflow-y-auto pb-24">
      {groups.map((g) => (
        <section key={g.key} aria-label={g.title}>
          {groups.length > 1 || g.key !== "all" ? (
            <GroupHeader group={g} ws={ws} collapsed={!!collapsed[g.key]} onToggle={() => setCollapsed(g.key)} onAdd={() => onAdd(g)} />
          ) : null}
          {!collapsed[g.key] &&
            g.issues.map((issue) => (
              <IssueRow key={issue.id} issue={issue} ws={ws} focused={focusedId === issue.id} selected={sel.has(issue.id)} />
            ))}
          {!collapsed[g.key] && g.issues.length === 0 && (
            <div className="border-b border-line/60 px-10 py-3 text-[12px] text-fg-subtle">No issues</div>
          )}
        </section>
      ))}
    </div>
  );
}
