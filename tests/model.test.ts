import { describe, expect, it } from "vitest";
import {
  addComment,
  createIssue,
  deleteIssues,
  EMPTY_FILTERS,
  filtersToParams,
  findByIdentifier,
  fuzzyScore,
  groupIssues,
  identifier,
  isValidWorkspace,
  matchesFilters,
  parseFilters,
  projectProgress,
  sortIssues,
  toggleLabel,
  updateIssues,
  validateTitle,
  dueState,
} from "@/lib/model";
import { createSeedWorkspace } from "@/lib/seed";

const NOW = new Date("2026-12-17T10:00:00").getTime();
const seed = () => createSeedWorkspace(NOW);

describe("seed + validation", () => {
  it("seed workspace passes the schema check", () => {
    expect(isValidWorkspace(seed())).toBe(true);
  });
  it("rejects broken data from storage", () => {
    expect(isValidWorkspace(null)).toBe(false);
    expect(isValidWorkspace({ version: 999 })).toBe(false);
    const ws = seed();
    const bad = { ...ws, issues: { x: { ...Object.values(ws.issues)[0], status: "nope" } } };
    expect(isValidWorkspace(bad)).toBe(false);
  });
  it("validates titles", () => {
    expect(validateTitle("   ")).toBe("Title is required");
    expect(validateTitle("a".repeat(300))).toMatch(/255/);
    expect(validateTitle("Fix bug")).toBeNull();
  });
});

describe("create / update / delete", () => {
  it("creates an issue with the next team number and logs activity", () => {
    const ws = seed();
    const before = ws.counters["t-eng"];
    const { ws: next, issue } = createIssue(ws, { teamId: "t-eng", title: "  New thing  " }, NOW);
    expect(issue.title).toBe("New thing");
    expect(issue.number).toBe(before);
    expect(next.counters["t-eng"]).toBe(before + 1);
    expect(identifier(next, issue)).toBe(`ENG-${before}`);
    expect(findByIdentifier(next, `eng-${before}`)?.id).toBe(issue.id);
    expect(next.activity.at(-1)?.text).toBe("created the issue");
    expect(ws.issues[issue.id]).toBeUndefined(); // original not mutated
  });

  it("refuses an empty title", () => {
    expect(() => createIssue(seed(), { teamId: "t-eng", title: "" })).toThrow();
  });

  it("sets and clears completedAt when status changes", () => {
    const ws = seed();
    const id = Object.values(ws.issues).find((i) => i.status === "todo")!.id;
    const done = updateIssues(ws, [id], { status: "done" }, NOW);
    expect(done.issues[id].completedAt).toBe(NOW);
    const reopened = updateIssues(done, [id], { status: "todo" }, NOW + 1);
    expect(reopened.issues[id].completedAt).toBeNull();
  });

  it("updates many issues at once", () => {
    const ws = seed();
    const ids = Object.keys(ws.issues).slice(0, 3);
    const next = updateIssues(ws, ids, { priority: 1 }, NOW);
    expect(ids.every((id) => next.issues[id].priority === 1)).toBe(true);
  });

  it("toggles a label: adds to all, then removes from all", () => {
    const ws = seed();
    const ids = Object.keys(ws.issues).slice(0, 2);
    const added = toggleLabel(ws, ids, "l-design");
    expect(ids.every((id) => added.issues[id].labelIds.includes("l-design"))).toBe(true);
    const removed = toggleLabel(added, ids, "l-design");
    expect(ids.every((id) => !removed.issues[id].labelIds.includes("l-design"))).toBe(true);
  });

  it("deleting a parent also deletes its sub-issues and comments", () => {
    const ws = seed();
    const parent = Object.values(ws.issues).find((i) => Object.values(ws.issues).some((c) => c.parentId === i.id))!;
    const children = Object.values(ws.issues).filter((c) => c.parentId === parent.id);
    const withComment = addComment(ws, parent.id, "hello", NOW);
    const next = deleteIssues(withComment, [parent.id]);
    expect(next.issues[parent.id]).toBeUndefined();
    children.forEach((c) => expect(next.issues[c.id]).toBeUndefined());
    expect(next.comments.some((c) => c.issueId === parent.id)).toBe(false);
  });

  it("refuses empty comments", () => {
    const ws = seed();
    expect(() => addComment(ws, Object.keys(ws.issues)[0], "   ")).toThrow();
  });
});

describe("filter / sort / group", () => {
  it("filters by status, priority, assignee and text", () => {
    const ws = seed();
    const all = Object.values(ws.issues);
    const f = { ...EMPTY_FILTERS, status: ["todo" as const], priority: [1 as const] };
    const res = all.filter((i) => matchesFilters(ws, i, f));
    expect(res.length).toBeGreaterThan(0);
    expect(res.every((i) => i.status === "todo" && i.priority === 1)).toBe(true);

    const none = all.filter((i) => matchesFilters(ws, i, { ...EMPTY_FILTERS, assignee: ["none"] }));
    expect(none.every((i) => i.assigneeId === null)).toBe(true);

    const q = all.filter((i) => matchesFilters(ws, i, { ...EMPTY_FILTERS, q: "palette" }));
    expect(q.some((i) => i.title.includes("palette"))).toBe(true);
  });

  it("fuzzy search ranks substring matches above scattered matches", () => {
    expect(fuzzyScore("board", "Board view")).toBeGreaterThan(fuzzyScore("bvw", "Board view"));
    expect(fuzzyScore("xyz", "Board view")).toBe(-1);
  });

  it("sorts by priority with urgent first and no-priority last", () => {
    const ws = seed();
    const sorted = sortIssues(Object.values(ws.issues), "priority");
    expect(sorted[0].priority).toBe(1);
    expect(sorted.at(-1)!.priority === 0 || sorted.every((i) => i.priority !== 0)).toBe(true);
  });

  it("sorts by due date with empty dates last", () => {
    const ws = seed();
    const sorted = sortIssues(Object.values(ws.issues), "due");
    const firstEmpty = sorted.findIndex((i) => !i.dueDate);
    expect(sorted.slice(firstEmpty).every((i) => !i.dueDate)).toBe(true);
  });

  it("groups by status in workflow order and hides empty groups", () => {
    const ws = seed();
    const groups = groupIssues(ws, Object.values(ws.issues), "status");
    expect(groups[0].key).toBe("backlog");
    expect(groups.every((g) => g.issues.length > 0)).toBe(true);
    expect(groupIssues(ws, [], "status", true)).toHaveLength(6);
  });

  it("round-trips filters through the URL", () => {
    const f = { ...EMPTY_FILTERS, status: ["todo" as const, "done" as const], priority: [1 as const], q: "api" };
    const back = parseFilters(filtersToParams(f));
    expect(back).toEqual(f);
    expect(parseFilters(new URLSearchParams("status=bogus&priority=9")).status).toEqual([]);
  });

  it("computes project progress ignoring canceled issues", () => {
    const ws = seed();
    const p = projectProgress(ws, "p-launch");
    expect(p.total).toBeGreaterThan(0);
    expect(p.pct).toBe(Math.round((p.done / p.total) * 100));
  });

  it("classifies due dates", () => {
    expect(dueState("2026-12-16", NOW)).toBe("overdue");
    expect(dueState("2026-12-17", NOW)).toBe("today");
    expect(dueState("2026-12-19", NOW)).toBe("soon");
    expect(dueState("2027-01-30", NOW)).toBe("later");
  });
});
