"use client";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useHotkeys } from "@/hooks/useHotkeys";
import { STATUS_BY_ID } from "@/lib/constants";
import { filtersToParams, groupIssues, hasActiveFilters, identifier, matchesFilters, parseFilters, sortIssues, type IssueGroup } from "@/lib/model";
import { DEFAULT_VIEW, actions, useData, useUI, type ViewPrefs } from "@/lib/store";
import type { Filters, GroupBy, Issue, OrderBy, StatusId } from "@/lib/types";
import { FilterBar } from "./FilterBar";
import { Icon, StatusIcon } from "./icons";
import { IssueBoard } from "./IssueBoard";
import { IssueList } from "./IssueList";
import { Popover } from "./Popover";
import { Button, EmptyState, Kbd, cx } from "./ui";

type Tab = "all" | "active" | "backlog";
const TAB_STATUSES: Record<Tab, StatusId[] | null> = {
  all: null,
  active: ["todo", "in_progress", "in_review"],
  backlog: ["backlog"],
};

export interface IssuesScope {
  /** key for saving display settings */
  key: string;
  title: React.ReactNode;
  icon: React.ReactNode;
  /** which issues belong to this view at all */
  include: (i: Issue) => boolean;
  /** defaults for issues created from this view */
  createDefaults: { teamId: string; assigneeId?: string };
  hideFilters?: ("assignee" | "project")[];
}

export function PageHeader({ children, right }: { children: React.ReactNode; right?: React.ReactNode }) {
  return (
    <header className="flex h-11 shrink-0 items-center gap-2 border-b border-line px-2 md:px-4">
      <button
        aria-label="Open navigation"
        onClick={() => useUI.getState().set({ mobileNavOpen: true })}
        className="rounded-md p-1.5 text-fg-muted hover:bg-hover hover:text-fg md:hidden"
      >
        <Icon.Menu size={16} />
      </button>
      <SidebarToggle />
      <div className="flex min-w-0 flex-1 items-center gap-2 text-[13px]">{children}</div>
      {right}
    </header>
  );
}

function SidebarToggle() {
  const collapsed = useUI((s) => s.sidebarCollapsed);
  if (!collapsed) return null;
  return (
    <button
      aria-label="Show sidebar ([)"
      title="Show sidebar  ["
      onClick={() => useUI.getState().set({ sidebarCollapsed: false })}
      className="hidden rounded-md p-1.5 text-fg-muted hover:bg-hover hover:text-fg md:block"
    >
      <Icon.Sidebar size={16} />
    </button>
  );
}

function DisplayMenu({ prefs, setPrefs }: { prefs: ViewPrefs; setPrefs: (p: Partial<ViewPrefs>) => void }) {
  const [open, setOpen] = useState(false);
  const row = "flex items-center justify-between gap-4 px-2 py-1.5 text-[12px] text-fg-muted";
  const select = "h-7 rounded-md border border-line-strong bg-surface-2 px-1.5 text-[12px] text-fg outline-none";
  return (
    <div className="relative">
      <Button variant="outline" size="sm" data-popover-trigger onClick={() => setOpen((o) => !o)} aria-expanded={open} aria-label="Display options">
        <Icon.Sliders size={14} />
        <span className="hidden sm:inline">Display</span>
      </Button>
      <Popover open={open} onClose={() => setOpen(false)} className="w-64">
        <div className="mb-1.5 grid grid-cols-2 gap-1 rounded-md bg-surface-2 p-1">
          {(["list", "board"] as const).map((m) => (
            <button
              key={m}
              onClick={() => setPrefs({ mode: m })}
              aria-pressed={prefs.mode === m}
              className={cx(
                "flex h-12 flex-col items-center justify-center gap-0.5 rounded text-[11px] capitalize",
                prefs.mode === m ? "bg-surface text-fg shadow-sm" : "text-fg-subtle hover:text-fg",
              )}
            >
              {m === "list" ? <Icon.List size={15} /> : <Icon.Board size={15} />}
              {m}
            </button>
          ))}
        </div>
        {prefs.mode === "list" && (
          <label className={row}>
            Grouping
            <select className={select} value={prefs.groupBy} onChange={(e) => setPrefs({ groupBy: e.target.value as GroupBy })}>
              <option value="status">Status</option>
              <option value="priority">Priority</option>
              <option value="assignee">Assignee</option>
              <option value="project">Project</option>
              <option value="none">No grouping</option>
            </select>
          </label>
        )}
        <label className={row}>
          Ordering
          <select className={select} value={prefs.orderBy} onChange={(e) => setPrefs({ orderBy: e.target.value as OrderBy })}>
            <option value="priority">Priority</option>
            <option value="updated">Last updated</option>
            <option value="created">Last created</option>
            <option value="due">Due date</option>
            <option value="title">Title</option>
          </select>
        </label>
        <label className={cx(row, "cursor-pointer")}>
          Show completed issues
          <input type="checkbox" checked={prefs.showCompleted} onChange={(e) => setPrefs({ showCompleted: e.target.checked })} className="accent-[var(--accent)]" />
        </label>
        <div className="mt-1 border-t border-line px-2 pt-2 text-[11px] text-fg-subtle">
          Toggle layout with <Kbd>⌘</Kbd> <Kbd>B</Kbd>
        </div>
      </Popover>
    </div>
  );
}

function SelectionBar({ ids }: { ids: string[] }) {
  if (!ids.length) return null;
  const ui = useUI.getState();
  const btn = "inline-flex h-7 items-center gap-1.5 rounded-md px-2 text-[12px] text-fg-muted hover:bg-hover hover:text-fg";
  return (
    <div className="anim-toast fixed bottom-4 left-1/2 z-30 flex -translate-x-1/2 items-center gap-1 rounded-lg border border-line-strong bg-surface-2 p-1 shadow-pop">
      <span className="flex items-center gap-2 px-2 text-[12px] text-fg">
        {ids.length} selected
        <button aria-label="Clear selection" onClick={ui.clearSelection} className="text-fg-subtle hover:text-fg">
          <Icon.Close size={12} />
        </button>
      </span>
      <span className="h-4 w-px bg-line-strong" />
      <button className={btn} onClick={() => ui.openMenu("status", { type: "issues", ids })}>
        <StatusIcon status="in_progress" size={13} /> <span className="hidden sm:inline">Status</span> <Kbd>S</Kbd>
      </button>
      <button className={btn} onClick={() => ui.openMenu("priority", { type: "issues", ids })}>
        <span className="hidden sm:inline">Priority</span> <Kbd>P</Kbd>
      </button>
      <button className={btn} onClick={() => ui.openMenu("assignee", { type: "issues", ids })}>
        <Icon.User size={13} /> <Kbd>A</Kbd>
      </button>
      <button className={btn} onClick={() => ui.openMenu("labels", { type: "issues", ids })}>
        <Icon.Tag size={13} /> <Kbd>L</Kbd>
      </button>
      <button className={cx(btn, "hover:text-danger")} aria-label="Delete selected" onClick={() => actions.remove(ids)}>
        <Icon.Trash size={13} />
      </button>
    </div>
  );
}

export function IssuesView({ scope }: { scope: IssuesScope }) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const ws = useData((s) => s.ws);
  const stored = useUI((s) => s.views[scope.key]);
  const selectedIds = useUI((s) => s.selectedIds);
  const blocked = useUI((s) => s.paletteOpen || s.createOpen || !!s.menu || s.helpOpen);
  const prefs: ViewPrefs = { ...DEFAULT_VIEW, ...stored };
  const setPrefs = useCallback((p: Partial<ViewPrefs>) => useUI.getState().setView(scope.key, p), [scope.key]);
  const searchRef = useRef<HTMLInputElement>(null);
  const [collapsed, setCollapsed] = useState<Record<string, boolean>>({});

  const filters = useMemo(() => parseFilters(new URLSearchParams(searchParams.toString())), [searchParams]);
  const tab = ((searchParams.get("tab") as Tab) || "all") as Tab;

  const setFilters = useCallback(
    (f: Filters) => {
      const sp = filtersToParams(f, new URLSearchParams(searchParams.toString()));
      const qs = sp.toString();
      router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
    },
    [router, pathname, searchParams],
  );
  const setTab = (t: Tab) => {
    const sp = new URLSearchParams(searchParams.toString());
    if (t === "all") sp.delete("tab");
    else sp.set("tab", t);
    const qs = sp.toString();
    router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
  };

  const scoped = useMemo(() => Object.values(ws.issues).filter(scope.include), [ws, scope]);
  const visible = useMemo(() => {
    const tabStatuses = TAB_STATUSES[tab];
    const list = scoped.filter(
      (i) =>
        (!tabStatuses || tabStatuses.includes(i.status)) &&
        (prefs.showCompleted || !STATUS_BY_ID[i.status].closed) &&
        matchesFilters(ws, i, filters),
    );
    return sortIssues(list, prefs.orderBy);
  }, [scoped, tab, prefs.showCompleted, prefs.orderBy, filters, ws]);

  const groups = useMemo(() => groupIssues(ws, visible, prefs.groupBy), [ws, visible, prefs.groupBy]);

  // The order J/K moves through: list order (minus collapsed groups) or board columns.
  const orderedIds = useMemo(() => {
    if (prefs.mode === "board") {
      return groupIssues(ws, visible, "status").flatMap((g) => g.issues.map((i) => i.id));
    }
    return groups.filter((g) => !collapsed[g.key]).flatMap((g) => g.issues.map((i) => i.id));
  }, [groups, collapsed, prefs.mode, visible, ws]);

  useEffect(() => {
    useUI.getState().set({ visibleIds: orderedIds });
  }, [orderedIds]);

  useEffect(() => {
    const qs = searchParams.toString();
    useUI.getState().set({ lastListUrl: qs ? `${pathname}?${qs}` : pathname });
  }, [pathname, searchParams]);

  // Leaving the view: clear focus/selection so S/P/A/L don't act on hidden issues.
  useEffect(() => {
    useUI.getState().set({ pageIssueId: null });
    return () => useUI.getState().set({ focusedId: null, selectedIds: [] });
  }, []);

  const move = (dir: 1 | -1) => {
    const { focusedId } = useUI.getState();
    if (!orderedIds.length) return;
    const idx = focusedId ? orderedIds.indexOf(focusedId) : -1;
    const next = idx === -1 ? (dir === 1 ? 0 : orderedIds.length - 1) : Math.min(Math.max(idx + dir, 0), orderedIds.length - 1);
    const id = orderedIds[next];
    useUI.getState().set({ focusedId: id });
    document.getElementById(`row-${id}`)?.scrollIntoView({ block: "nearest" });
  };

  const toggleView = useCallback(() => setPrefs({ mode: prefs.mode === "list" ? "board" : "list" }), [prefs.mode, setPrefs]);
  useEffect(() => {
    window.addEventListener("lc:toggle-view", toggleView);
    return () => window.removeEventListener("lc:toggle-view", toggleView);
  }, [toggleView]);

  useHotkeys(
    {
      j: () => move(1),
      ArrowDown: () => move(1),
      k: () => move(-1),
      ArrowUp: () => move(-1),
      x: () => {
        const id = useUI.getState().focusedId;
        if (id) useUI.getState().toggleSelected(id);
      },
      Enter: () => {
        const id = useUI.getState().focusedId;
        if (id && ws.issues[id]) router.push(`/issue/${identifier(ws, ws.issues[id])}`);
      },
      "mod+a": () => useUI.getState().set({ selectedIds: orderedIds }),
      Escape: () => {
        const ui = useUI.getState();
        if (ui.selectedIds.length) ui.clearSelection();
        else ui.set({ focusedId: null });
      },
      "/": () => searchRef.current?.focus(),
      "mod+b": toggleView,
    },
    !blocked,
  );

  const createIn = (g: { status?: StatusId; priority?: Issue["priority"]; key?: string }) => {
    const extra: Record<string, unknown> = {};
    if (g.status) extra.status = g.status;
    if (g.priority !== undefined) extra.priority = g.priority;
    if (prefs.groupBy === "assignee" && g.key && !g.status) extra.assigneeId = g.key === "none" ? null : g.key;
    if (prefs.groupBy === "project" && g.key && !g.status) extra.projectId = g.key === "none" ? null : g.key;
    useUI.getState().openCreate({ ...scope.createDefaults, ...extra });
  };

  const filtering = hasActiveFilters(filters) || tab !== "all";

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <PageHeader
        right={
          <div className="flex items-center gap-1.5">
            <div className="hidden rounded-md border border-line-strong p-0.5 sm:flex" role="group" aria-label="Layout">
              {(["list", "board"] as const).map((m) => (
                <button
                  key={m}
                  aria-label={`${m} view`}
                  aria-pressed={prefs.mode === m}
                  title={`${m === "list" ? "List" : "Board"} view  ⌘B`}
                  onClick={() => setPrefs({ mode: m })}
                  className={cx("rounded p-1", prefs.mode === m ? "bg-active text-fg" : "text-fg-subtle hover:text-fg")}
                >
                  {m === "list" ? <Icon.List size={14} /> : <Icon.Board size={14} />}
                </button>
              ))}
            </div>
            <DisplayMenu prefs={prefs} setPrefs={setPrefs} />
          </div>
        }
      >
        <span className="flex items-center gap-2 font-medium text-fg">
          {scope.icon}
          {scope.title}
        </span>
        <nav className="ml-2 hidden items-center gap-1 sm:flex" aria-label="Issue tabs">
          {(["all", "active", "backlog"] as const).map((t) => (
            <button
              key={t}
              onClick={() => setTab(t)}
              aria-current={tab === t ? "page" : undefined}
              className={cx(
                "h-6 rounded-md border px-2 text-[12px] capitalize transition-colors",
                tab === t ? "border-line-strong bg-active text-fg" : "border-transparent text-fg-muted hover:bg-hover",
              )}
            >
              {t === "all" ? "All issues" : t}
            </button>
          ))}
        </nav>
      </PageHeader>

      <FilterBar filters={filters} setFilters={setFilters} hide={scope.hideFilters} searchRef={searchRef} />

      {scoped.length === 0 ? (
        <EmptyState
          icon={<Icon.Layers size={22} />}
          title="No issues yet"
          body="Issues you create here will show up in this list. Press C anywhere to create one."
          action={
            <Button variant="primary" size="md" onClick={() => useUI.getState().openCreate(scope.createDefaults)}>
              <Icon.Plus size={14} /> Create issue
            </Button>
          }
        />
      ) : visible.length === 0 ? (
        <EmptyState
          icon={<Icon.Filter size={22} />}
          title="No matching issues"
          body={filtering ? "Nothing matches the current tab, search and filters." : "All issues here are completed. Turn on “Show completed issues” to see them."}
          action={
            <Button
              variant="outline"
              size="md"
              onClick={() => {
                if (filtering) router.replace(pathname, { scroll: false });
                else setPrefs({ showCompleted: true });
              }}
            >
              {filtering ? "Clear filters" : "Show completed"}
            </Button>
          }
        />
      ) : prefs.mode === "board" ? (
        <IssueBoard issues={visible} showCompleted={prefs.showCompleted} onAdd={(status) => createIn({ status })} />
      ) : (
        <IssueList
          groups={groups}
          collapsed={collapsed}
          setCollapsed={(k) => setCollapsed((c) => ({ ...c, [k]: !c[k] }))}
          onAdd={(g: IssueGroup) => createIn(g)}
        />
      )}

      <SelectionBar ids={selectedIds.filter((id) => ws.issues[id])} />

      {/* Floating create button on phones */}
      <button
        aria-label="Create issue"
        onClick={() => useUI.getState().openCreate(scope.createDefaults)}
        className={cx(
          "fixed bottom-5 right-5 z-20 flex h-12 w-12 items-center justify-center rounded-full bg-accent text-white shadow-pop md:hidden",
          selectedIds.length > 0 && "hidden",
        )}
      >
        <Icon.Compose size={18} />
      </button>
    </div>
  );
}
