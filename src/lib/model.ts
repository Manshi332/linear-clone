/**
 * Pure functions over the Workspace. No React, no storage — so they are easy to unit test.
 * Every mutation returns a NEW workspace object (needed for undo/redo snapshots).
 */
import { PRIORITY_RANK, SCHEMA_VERSION, STATUSES, STATUS_BY_ID } from "./constants";
import type {
  Filters,
  GroupBy,
  Issue,
  IssuePatch,
  NewIssueInput,
  OrderBy,
  Priority,
  StatusId,
  Workspace,
} from "./types";

let idCounter = 0;
export function makeId(prefix: string): string {
  idCounter += 1;
  return `${prefix}-${Date.now().toString(36)}-${idCounter.toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

// ── identifiers ──────────────────────────────────────────────────────────────

export function identifier(ws: Workspace, issue: Issue): string {
  const team = ws.teams.find((t) => t.id === issue.teamId);
  return `${team?.key ?? "?"}-${issue.number}`;
}

export function findByIdentifier(ws: Workspace, ident: string): Issue | undefined {
  const m = /^([A-Za-z]+)-(\d+)$/.exec(ident.trim());
  if (!m) return undefined;
  const team = ws.teams.find((t) => t.key.toLowerCase() === m[1].toLowerCase());
  if (!team) return undefined;
  const n = Number(m[2]);
  return Object.values(ws.issues).find((i) => i.teamId === team.id && i.number === n);
}

// ── validation ───────────────────────────────────────────────────────────────

export const TITLE_MAX = 255;
export const DESCRIPTION_MAX = 20000;

export function validateTitle(title: string): string | null {
  const t = title.trim();
  if (!t) return "Title is required";
  if (t.length > TITLE_MAX) return `Title must be ${TITLE_MAX} characters or fewer`;
  return null;
}

/** Checks that data loaded from storage has the shape we expect. */
export function isValidWorkspace(x: unknown): x is Workspace {
  if (!x || typeof x !== "object") return false;
  const w = x as Partial<Workspace>;
  if (w.version !== SCHEMA_VERSION) return false;
  if (typeof w.currentUserId !== "string") return false;
  if (!Array.isArray(w.users) || !Array.isArray(w.teams) || !Array.isArray(w.labels) || !Array.isArray(w.projects)) return false;
  if (!Array.isArray(w.comments) || !Array.isArray(w.activity)) return false;
  if (!w.issues || typeof w.issues !== "object" || !w.counters || typeof w.counters !== "object") return false;
  const validStatus = new Set(STATUSES.map((s) => s.id));
  for (const issue of Object.values(w.issues)) {
    if (!issue || typeof issue !== "object") return false;
    if (typeof issue.id !== "string" || typeof issue.title !== "string" || typeof issue.number !== "number") return false;
    if (!validStatus.has(issue.status)) return false;
    if (![0, 1, 2, 3, 4].includes(issue.priority)) return false;
    if (!Array.isArray(issue.labelIds)) return false;
  }
  return true;
}

// ── mutations ────────────────────────────────────────────────────────────────

function log(ws: Workspace, issueId: string, text: string, now: number): Workspace["activity"] {
  return [...ws.activity, { id: makeId("a"), issueId, actorId: ws.currentUserId, text, createdAt: now }];
}

export function createIssue(ws: Workspace, input: NewIssueInput, now = Date.now()): { ws: Workspace; issue: Issue } {
  const err = validateTitle(input.title);
  if (err) throw new Error(err);
  const number = ws.counters[input.teamId] ?? 1;
  const status = input.status ?? "todo";
  const issue: Issue = {
    id: makeId("i"),
    teamId: input.teamId,
    number,
    title: input.title.trim(),
    description: (input.description ?? "").slice(0, DESCRIPTION_MAX),
    status,
    priority: input.priority ?? 0,
    assigneeId: input.assigneeId ?? null,
    creatorId: ws.currentUserId,
    labelIds: input.labelIds ?? [],
    projectId: input.projectId ?? null,
    parentId: input.parentId ?? null,
    dueDate: input.dueDate ?? null,
    createdAt: now,
    updatedAt: now,
    completedAt: STATUS_BY_ID[status].closed ? now : null,
  };
  return {
    issue,
    ws: {
      ...ws,
      issues: { ...ws.issues, [issue.id]: issue },
      counters: { ...ws.counters, [input.teamId]: number + 1 },
      activity: log(ws, issue.id, "created the issue", now),
    },
  };
}

function describePatch(ws: Workspace, patch: IssuePatch): string | null {
  if (patch.status) return `changed status to ${STATUS_BY_ID[patch.status].name}`;
  if (patch.priority !== undefined) return `set priority to ${["No priority", "Urgent", "High", "Medium", "Low"][patch.priority]}`;
  if (patch.assigneeId !== undefined)
    return patch.assigneeId ? `assigned to ${ws.users.find((u) => u.id === patch.assigneeId)?.name ?? "someone"}` : "removed the assignee";
  if (patch.projectId !== undefined)
    return patch.projectId ? `moved to project ${ws.projects.find((p) => p.id === patch.projectId)?.name ?? ""}` : "removed from project";
  if (patch.dueDate !== undefined) return patch.dueDate ? `set due date to ${patch.dueDate}` : "removed the due date";
  if (patch.labelIds) return "updated labels";
  if (patch.title !== undefined) return "changed the title";
  if (patch.description !== undefined) return null; // too noisy to log every edit
  return null;
}

export function updateIssues(ws: Workspace, ids: string[], patch: IssuePatch, now = Date.now()): Workspace {
  if (patch.title !== undefined) {
    const err = validateTitle(patch.title);
    if (err) throw new Error(err);
  }
  const issues = { ...ws.issues };
  let activity = ws.activity;
  const text = describePatch(ws, patch);
  let changed = false;
  for (const id of ids) {
    const cur = issues[id];
    if (!cur) continue;
    const next: Issue = { ...cur, ...patch, updatedAt: now };
    if (patch.title !== undefined) next.title = patch.title.trim();
    if (patch.description !== undefined) next.description = patch.description.slice(0, DESCRIPTION_MAX);
    if (patch.parentId === id) next.parentId = cur.parentId; // an issue can't be its own parent
    if (patch.status && patch.status !== cur.status) {
      next.completedAt = STATUS_BY_ID[patch.status].closed ? now : null;
    }
    issues[id] = next;
    changed = true;
    if (text) activity = [...activity, { id: makeId("a"), issueId: id, actorId: ws.currentUserId, text, createdAt: now }];
  }
  return changed ? { ...ws, issues, activity } : ws;
}

/** Toggle a label on many issues: if every issue has it, remove it; otherwise add it to all. */
export function toggleLabel(ws: Workspace, ids: string[], labelId: string, now = Date.now()): Workspace {
  const targets = ids.map((id) => ws.issues[id]).filter(Boolean);
  const allHave = targets.length > 0 && targets.every((i) => i.labelIds.includes(labelId));
  const issues = { ...ws.issues };
  for (const t of targets) {
    const labelIds = allHave ? t.labelIds.filter((l) => l !== labelId) : Array.from(new Set([...t.labelIds, labelId]));
    issues[t.id] = { ...t, labelIds, updatedAt: now };
  }
  return { ...ws, issues };
}

/** Deletes issues and their sub-issues (recursively), comments and activity. */
export function deleteIssues(ws: Workspace, ids: string[]): Workspace {
  const doomed = new Set(ids.filter((id) => ws.issues[id]));
  let grew = true;
  while (grew) {
    grew = false;
    for (const i of Object.values(ws.issues)) {
      if (i.parentId && doomed.has(i.parentId) && !doomed.has(i.id)) {
        doomed.add(i.id);
        grew = true;
      }
    }
  }
  const issues: Record<string, Issue> = {};
  for (const [id, i] of Object.entries(ws.issues)) if (!doomed.has(id)) issues[id] = i;
  return {
    ...ws,
    issues,
    comments: ws.comments.filter((c) => !doomed.has(c.issueId)),
    activity: ws.activity.filter((a) => !doomed.has(a.issueId)),
  };
}

export function addComment(ws: Workspace, issueId: string, body: string, now = Date.now()): Workspace {
  const text = body.trim();
  if (!text) throw new Error("Comment can't be empty");
  if (!ws.issues[issueId]) throw new Error("Issue not found");
  return {
    ...ws,
    comments: [...ws.comments, { id: makeId("c"), issueId, authorId: ws.currentUserId, body: text, createdAt: now }],
    issues: { ...ws.issues, [issueId]: { ...ws.issues[issueId], updatedAt: now } },
  };
}

export function deleteComment(ws: Workspace, commentId: string): Workspace {
  return { ...ws, comments: ws.comments.filter((c) => c.id !== commentId) };
}

// ── queries ──────────────────────────────────────────────────────────────────

export const EMPTY_FILTERS: Filters = { status: [], priority: [], assignee: [], label: [], project: [], q: "" };

export function hasActiveFilters(f: Filters): boolean {
  return f.status.length + f.priority.length + f.assignee.length + f.label.length + f.project.length > 0 || f.q.trim() !== "";
}

/** Simple subsequence fuzzy match. Returns a score (higher is better) or -1 for no match. */
export function fuzzyScore(query: string, text: string): number {
  const q = query.toLowerCase().trim();
  const t = text.toLowerCase();
  if (!q) return 0;
  const direct = t.indexOf(q);
  if (direct !== -1) {
    // substring matches always rank first; matches at the start of a word rank higher
    const wordStart = direct === 0 || /[\s\-_/(]/.test(t[direct - 1]);
    return 1000 - direct + (wordStart ? 100 : 0);
  }
  let score = 0;
  let ti = 0;
  let streak = 0;
  for (const ch of q) {
    if (ch === " ") continue;
    const found = t.indexOf(ch, ti);
    if (found === -1) return -1;
    streak = found === ti ? streak + 1 : 0;
    score += 1 + streak * 2 - Math.min(found - ti, 10) * 0.1;
    ti = found + 1;
  }
  return score;
}

export function matchesFilters(ws: Workspace, issue: Issue, f: Filters): boolean {
  if (f.status.length && !f.status.includes(issue.status)) return false;
  if (f.priority.length && !f.priority.includes(issue.priority)) return false;
  if (f.assignee.length && !f.assignee.includes(issue.assigneeId ?? "none")) return false;
  if (f.project.length && !f.project.includes(issue.projectId ?? "none")) return false;
  if (f.label.length && !f.label.some((l) => issue.labelIds.includes(l))) return false;
  if (f.q.trim()) {
    const hay = `${identifier(ws, issue)} ${issue.title}`;
    if (fuzzyScore(f.q, hay) < 0) return false;
  }
  return true;
}

export function sortIssues(issues: Issue[], order: OrderBy): Issue[] {
  const copy = [...issues];
  const byNumberDesc = (a: Issue, b: Issue) => b.number - a.number || a.teamId.localeCompare(b.teamId);
  copy.sort((a, b) => {
    switch (order) {
      case "priority":
        return PRIORITY_RANK[a.priority] - PRIORITY_RANK[b.priority] || b.updatedAt - a.updatedAt;
      case "updated":
        return b.updatedAt - a.updatedAt;
      case "created":
        return b.createdAt - a.createdAt || byNumberDesc(a, b);
      case "due": {
        if (a.dueDate === b.dueDate) return PRIORITY_RANK[a.priority] - PRIORITY_RANK[b.priority];
        if (!a.dueDate) return 1;
        if (!b.dueDate) return -1;
        return a.dueDate.localeCompare(b.dueDate);
      }
      case "title":
        return a.title.localeCompare(b.title);
    }
  });
  return copy;
}

export interface IssueGroup {
  key: string;
  title: string;
  issues: Issue[];
  /** for status groups: used to create an issue already in this status */
  status?: StatusId;
  priority?: Priority;
}

export function groupIssues(ws: Workspace, issues: Issue[], groupBy: GroupBy, showEmpty = false): IssueGroup[] {
  if (groupBy === "none") return [{ key: "all", title: "All issues", issues }];

  if (groupBy === "status") {
    return STATUSES.map((s) => ({ key: s.id, title: s.name, status: s.id, issues: issues.filter((i) => i.status === s.id) })).filter(
      (g) => showEmpty || g.issues.length > 0,
    );
  }
  if (groupBy === "priority") {
    const order: Priority[] = [1, 2, 3, 4, 0];
    const names = ["No priority", "Urgent", "High", "Medium", "Low"];
    return order
      .map((p) => ({ key: `p${p}`, title: names[p], priority: p, issues: issues.filter((i) => i.priority === p) }))
      .filter((g) => showEmpty || g.issues.length > 0);
  }
  if (groupBy === "assignee") {
    const groups: IssueGroup[] = ws.users.map((u) => ({ key: u.id, title: u.name, issues: issues.filter((i) => i.assigneeId === u.id) }));
    groups.push({ key: "none", title: "No assignee", issues: issues.filter((i) => !i.assigneeId) });
    return groups.filter((g) => showEmpty || g.issues.length > 0);
  }
  // project
  const groups: IssueGroup[] = ws.projects.map((p) => ({ key: p.id, title: p.name, issues: issues.filter((i) => i.projectId === p.id) }));
  groups.push({ key: "none", title: "No project", issues: issues.filter((i) => !i.projectId) });
  return groups.filter((g) => showEmpty || g.issues.length > 0);
}

export function subIssues(ws: Workspace, parentId: string): Issue[] {
  return Object.values(ws.issues)
    .filter((i) => i.parentId === parentId)
    .sort((a, b) => a.number - b.number);
}

export function projectProgress(ws: Workspace, projectId: string): { done: number; total: number; pct: number } {
  const list = Object.values(ws.issues).filter((i) => i.projectId === projectId && i.status !== "canceled");
  const done = list.filter((i) => i.status === "done").length;
  return { done, total: list.length, pct: list.length ? Math.round((done / list.length) * 100) : 0 };
}

// ── URL ⇄ filters ────────────────────────────────────────────────────────────

const listParam = (sp: URLSearchParams, key: string) =>
  (sp.get(key) ?? "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);

export function parseFilters(sp: URLSearchParams): Filters {
  const validStatus = new Set<string>(STATUSES.map((s) => s.id));
  return {
    status: listParam(sp, "status").filter((s) => validStatus.has(s)) as StatusId[],
    priority: listParam(sp, "priority")
      .map(Number)
      .filter((n) => [0, 1, 2, 3, 4].includes(n)) as Priority[],
    assignee: listParam(sp, "assignee"),
    label: listParam(sp, "label"),
    project: listParam(sp, "project"),
    q: sp.get("q") ?? "",
  };
}

export function filtersToParams(f: Filters, base?: URLSearchParams): URLSearchParams {
  const sp = new URLSearchParams(base);
  const set = (key: string, values: (string | number)[]) => (values.length ? sp.set(key, values.join(",")) : sp.delete(key));
  set("status", f.status);
  set("priority", f.priority);
  set("assignee", f.assignee);
  set("label", f.label);
  set("project", f.project);
  if (f.q.trim()) sp.set("q", f.q);
  else sp.delete("q");
  return sp;
}

// ── dates ────────────────────────────────────────────────────────────────────

export function todayIso(now = Date.now()): string {
  const d = new Date(now);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

export type DueState = "overdue" | "today" | "soon" | "later";

export function dueState(due: string, now = Date.now()): DueState {
  const today = todayIso(now);
  if (due < today) return "overdue";
  if (due === today) return "today";
  const diff = (new Date(due + "T00:00:00").getTime() - new Date(today + "T00:00:00").getTime()) / 86400000;
  return diff <= 3 ? "soon" : "later";
}

export function formatDue(due: string, now = Date.now()): string {
  const st = dueState(due, now);
  if (st === "today") return "Today";
  const d = new Date(due + "T00:00:00");
  const tomorrow = todayIso(now + 86400000);
  if (due === tomorrow) return "Tomorrow";
  return d.toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

export function timeAgo(ms: number, now = Date.now()): string {
  const s = Math.max(0, Math.round((now - ms) / 1000));
  if (s < 45) return "just now";
  const m = Math.round(s / 60);
  if (m < 60) return `${m}m ago`;
  const h = Math.round(m / 60);
  if (h < 24) return `${h}h ago`;
  const d = Math.round(h / 24);
  if (d < 30) return `${d}d ago`;
  return new Date(ms).toLocaleDateString("en-US", { month: "short", day: "numeric" });
}
