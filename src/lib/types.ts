export type StatusId = "backlog" | "todo" | "in_progress" | "in_review" | "done" | "canceled";

/** 0 = no priority, 1 = urgent, 2 = high, 3 = medium, 4 = low (same order as Linear) */
export type Priority = 0 | 1 | 2 | 3 | 4;

export interface User {
  id: string;
  name: string;
  initials: string;
  color: string;
}

export interface Team {
  id: string;
  key: string; // e.g. "ENG" → identifiers like ENG-12
  name: string;
  color: string;
}

export interface Label {
  id: string;
  name: string;
  color: string;
}

export type ProjectState = "planned" | "started" | "paused" | "completed";

export interface Project {
  id: string;
  name: string;
  teamId: string;
  leadId: string | null;
  state: ProjectState;
  targetDate: string | null; // YYYY-MM-DD
  color: string;
}

export interface Issue {
  id: string;
  teamId: string;
  number: number;
  title: string;
  description: string;
  status: StatusId;
  priority: Priority;
  assigneeId: string | null;
  creatorId: string;
  labelIds: string[];
  projectId: string | null;
  parentId: string | null;
  dueDate: string | null; // YYYY-MM-DD
  createdAt: number;
  updatedAt: number;
  completedAt: number | null;
}

export interface Comment {
  id: string;
  issueId: string;
  authorId: string;
  body: string;
  createdAt: number;
}

export interface Activity {
  id: string;
  issueId: string;
  actorId: string;
  text: string;
  createdAt: number;
}

/** Everything that is persisted and covered by undo/redo. */
export interface Workspace {
  version: number;
  currentUserId: string;
  users: User[];
  teams: Team[];
  labels: Label[];
  projects: Project[];
  issues: Record<string, Issue>;
  comments: Comment[];
  activity: Activity[];
  /** next issue number per team id */
  counters: Record<string, number>;
}

export type GroupBy = "status" | "priority" | "assignee" | "project" | "none";
export type OrderBy = "priority" | "updated" | "created" | "due" | "title";
export type ViewMode = "list" | "board";

export interface Filters {
  status: StatusId[];
  priority: Priority[];
  assignee: string[]; // user id or "none"
  label: string[];
  project: string[]; // project id or "none"
  q: string;
}

export type IssuePatch = Partial<
  Pick<Issue, "title" | "description" | "status" | "priority" | "assigneeId" | "labelIds" | "projectId" | "dueDate" | "parentId">
>;

export interface NewIssueInput {
  teamId: string;
  title: string;
  description?: string;
  status?: StatusId;
  priority?: Priority;
  assigneeId?: string | null;
  labelIds?: string[];
  projectId?: string | null;
  parentId?: string | null;
  dueDate?: string | null;
}
