import { SCHEMA_VERSION } from "./constants";
import type { Issue, Priority, StatusId, Workspace } from "./types";

const DAY = 24 * 60 * 60 * 1000;

function isoDate(ms: number): string {
  const d = new Date(ms);
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${d.getFullYear()}-${m}-${day}`;
}

type SeedRow = [
  team: "t-eng" | "t-des",
  title: string,
  status: StatusId,
  priority: Priority,
  assignee: string | null,
  labels: string[],
  project: string | null,
  dueInDays: number | null,
  description?: string,
];

const ROWS: SeedRow[] = [
  ["t-eng", "Set up command palette with fuzzy search", "done", 2, "u-me", ["l-feature"], "p-launch", null, "Cmd/Ctrl + K opens a palette that searches issues and actions.\n\n- Fuzzy match on identifier and title\n- Arrow keys + Enter to run"],
  ["t-eng", "Keyboard navigation in issue list (J/K)", "done", 2, "u-me", ["l-feature"], "p-launch", null],
  ["t-eng", "Persist workspace to localStorage with schema check", "in_review", 1, "u-me", ["l-infra"], "p-launch", 2, "Saved data must survive refresh. Broken or old data should fall back to the demo seed instead of crashing."],
  ["t-eng", "Undo / redo for every issue change", "in_progress", 1, "u-me", ["l-feature"], "p-launch", 3],
  ["t-eng", "Board view with drag and drop between statuses", "in_progress", 2, "u-aarav", ["l-feature"], "p-launch", 4],
  ["t-eng", "Filter bar synced to the URL", "todo", 2, "u-diya", ["l-feature"], "p-launch", 6],
  ["t-eng", "Login page flashes white before dark theme loads", "todo", 1, "u-kabir", ["l-bug"], null, 1, "Steps:\n1. Hard refresh with dark theme selected\n2. Page shows a white frame for ~100 ms\n\nExpected: no flash."],
  ["t-eng", "Sync workspace across open browser tabs", "todo", 3, null, ["l-infra"], "p-launch", 9],
  ["t-eng", "Sub-issues with progress on parent", "backlog", 3, null, ["l-feature"], "p-api", null],
  ["t-eng", "Rate limit public API endpoints", "backlog", 2, "u-kabir", ["l-infra"], "p-api", 21],
  ["t-eng", "Webhook retries with exponential backoff", "backlog", 3, null, ["l-infra"], "p-api", null],
  ["t-eng", "Date picker closes when clicking month arrows", "todo", 2, "u-aarav", ["l-bug"], null, -1],
  ["t-eng", "Crash when description is longer than 10k characters", "in_progress", 1, "u-diya", ["l-bug"], null, 0],
  ["t-eng", "Write unit tests for filter and sort logic", "todo", 3, "u-me", ["l-infra"], "p-launch", 5],
  ["t-eng", "Migrate icons to a single SVG sprite", "canceled", 4, "u-kabir", ["l-improvement"], null, null],
  ["t-eng", "Reduce bundle size of the issue page", "backlog", 4, null, ["l-improvement"], null, null],
  ["t-eng", "API: list issues with cursor pagination", "in_review", 2, "u-kabir", ["l-feature"], "p-api", 7],
  ["t-eng", "Search highlights matched characters", "done", 4, "u-diya", ["l-improvement"], "p-launch", null],
  ["t-eng", "Escape should close nested menus one at a time", "todo", 3, "u-me", ["l-bug"], null, null],
  ["t-des", "Design empty states for all views", "in_progress", 2, "u-isha", ["l-design"], "p-launch", 3],
  ["t-des", "Mobile layout for the issue list at 390px", "todo", 2, "u-isha", ["l-design"], "p-mobile", 8],
  ["t-des", "Light theme colour tokens", "done", 3, "u-isha", ["l-design"], "p-launch", null],
  ["t-des", "Focus ring style that works on dark and light", "in_review", 2, "u-me", ["l-design", "l-improvement"], "p-launch", 2],
  ["t-des", "Onboarding checklist illustrations", "backlog", 4, null, ["l-design"], "p-mobile", null],
  ["t-des", "Priority icons are hard to tell apart for colour-blind users", "todo", 1, "u-isha", ["l-bug", "l-design"], null, 4],
  ["t-des", "Motion spec for modals and toasts", "backlog", 3, "u-aarav", ["l-design"], "p-mobile", null],
  ["t-des", "Bottom sheet pattern for mobile pickers", "todo", 3, null, ["l-design"], "p-mobile", 12],
];

export function createSeedWorkspace(now: number = Date.now()): Workspace {
  const issues: Record<string, Issue> = {};
  const counters: Record<string, number> = { "t-eng": 1, "t-des": 1 };

  ROWS.forEach((row, i) => {
    const [teamId, title, status, priority, assigneeId, labelIds, projectId, dueIn, description] = row;
    const number = counters[teamId]++;
    const createdAt = now - (ROWS.length - i) * 0.9 * DAY;
    const updatedAt = createdAt + ((i * 7) % 5) * 0.3 * DAY;
    const id = `i-${teamId === "t-eng" ? "eng" : "des"}-${number}`;
    issues[id] = {
      id,
      teamId,
      number,
      title,
      description: description ?? "",
      status,
      priority,
      assigneeId,
      creatorId: i % 3 === 0 ? "u-me" : i % 3 === 1 ? "u-aarav" : "u-isha",
      labelIds,
      projectId,
      parentId: null,
      dueDate: dueIn === null ? null : isoDate(now + dueIn * DAY),
      createdAt,
      updatedAt: Math.min(updatedAt, now),
      completedAt: status === "done" ? Math.min(updatedAt, now) : null,
    };
  });

  // Two sub-issues under "Sub-issues with progress on parent"
  const parent = Object.values(issues).find((x) => x.title.startsWith("Sub-issues"))!;
  for (const [title, status] of [
    ["Data model: parentId on issues", "done"],
    ["Show sub-issue list on issue page", "todo"],
  ] as const) {
    const number = counters["t-eng"]++;
    const id = `i-eng-${number}`;
    issues[id] = {
      ...parent,
      id,
      number,
      title,
      description: "",
      status,
      parentId: parent.id,
      assigneeId: "u-me",
      createdAt: now - 2 * DAY,
      updatedAt: now - DAY,
      completedAt: status === "done" ? now - DAY : null,
    };
  }

  return {
    version: SCHEMA_VERSION,
    currentUserId: "u-me",
    users: [
      { id: "u-me", name: "Manshi", initials: "M", color: "#5e6ad2" },
      { id: "u-aarav", name: "Aarav Shah", initials: "AS", color: "#26b5ce" },
      { id: "u-diya", name: "Diya Mehta", initials: "DM", color: "#f2994a" },
      { id: "u-kabir", name: "Kabir Rao", initials: "KR", color: "#4cb782" },
      { id: "u-isha", name: "Isha Verma", initials: "IV", color: "#eb5757" },
    ],
    teams: [
      { id: "t-eng", key: "ENG", name: "Engineering", color: "#5e6ad2" },
      { id: "t-des", key: "DES", name: "Design", color: "#f2994a" },
    ],
    labels: [
      { id: "l-bug", name: "Bug", color: "#eb5757" },
      { id: "l-feature", name: "Feature", color: "#bb87fc" },
      { id: "l-improvement", name: "Improvement", color: "#4ea7fc" },
      { id: "l-design", name: "Design", color: "#f2994a" },
      { id: "l-infra", name: "Infra", color: "#4cb782" },
    ],
    projects: [
      { id: "p-launch", name: "Public beta launch", teamId: "t-eng", leadId: "u-me", state: "started", targetDate: isoDate(now + 14 * DAY), color: "#5e6ad2" },
      { id: "p-api", name: "Public API v1", teamId: "t-eng", leadId: "u-kabir", state: "planned", targetDate: isoDate(now + 45 * DAY), color: "#4cb782" },
      { id: "p-mobile", name: "Mobile web polish", teamId: "t-des", leadId: "u-isha", state: "paused", targetDate: null, color: "#f2994a" },
    ],
    issues,
    comments: [
      { id: "c-1", issueId: "i-eng-3", authorId: "u-kabir", body: "Should we also handle the case where localStorage is full?", createdAt: now - 1.5 * DAY },
      { id: "c-2", issueId: "i-eng-3", authorId: "u-me", body: "Yes, writes are wrapped in try/catch and a toast warns the user. Data stays in memory.", createdAt: now - 1.2 * DAY },
    ],
    activity: [],
    counters,
  };
}
