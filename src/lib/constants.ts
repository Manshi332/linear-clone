import type { Priority, ProjectState, StatusId } from "./types";

export interface StatusMeta {
  id: StatusId;
  name: string;
  color: string;
  /** "open" statuses appear first; done/canceled are closed */
  closed: boolean;
}

export const STATUSES: StatusMeta[] = [
  { id: "backlog", name: "Backlog", color: "#95959f", closed: false },
  { id: "todo", name: "Todo", color: "var(--status-todo)", closed: false },
  { id: "in_progress", name: "In Progress", color: "var(--status-progress)", closed: false },
  { id: "in_review", name: "In Review", color: "#4cb782", closed: false },
  { id: "done", name: "Done", color: "#5e6ad2", closed: true },
  { id: "canceled", name: "Canceled", color: "#95959f", closed: true },
];

export const STATUS_BY_ID = Object.fromEntries(STATUSES.map((s) => [s.id, s])) as Record<StatusId, StatusMeta>;

export interface PriorityMeta {
  id: Priority;
  name: string;
  /** key shown in the picker (Linear uses 0–4) */
  key: string;
}

export const PRIORITIES: PriorityMeta[] = [
  { id: 0, name: "No priority", key: "0" },
  { id: 1, name: "Urgent", key: "1" },
  { id: 2, name: "High", key: "2" },
  { id: 3, name: "Medium", key: "3" },
  { id: 4, name: "Low", key: "4" },
];

export const PRIORITY_BY_ID = Object.fromEntries(PRIORITIES.map((p) => [p.id, p])) as Record<Priority, PriorityMeta>;

/** Sort rank: urgent first, "no priority" last */
export const PRIORITY_RANK: Record<Priority, number> = { 1: 0, 2: 1, 3: 2, 4: 3, 0: 4 };

export const PROJECT_STATES: Record<ProjectState, { name: string; color: string }> = {
  planned: { name: "Planned", color: "#95959f" },
  started: { name: "In progress", color: "#f2c94c" },
  paused: { name: "Paused", color: "#eb5757" },
  completed: { name: "Completed", color: "#5e6ad2" },
};

export const STORAGE_KEY = "linear-clone:workspace";
export const SCHEMA_VERSION = 1;
export const HISTORY_LIMIT = 50;
