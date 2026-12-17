"use client";
/**
 * Two Zustand stores:
 *  - useData: the persisted Workspace + undo/redo history (snapshots of the whole workspace).
 *  - useUI:   modals, menus, focus/selection, toasts, theme and per-view display settings.
 */
import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import { HISTORY_LIMIT, STORAGE_KEY } from "./constants";
import * as model from "./model";
import { isValidWorkspace } from "./model";
import { createSeedWorkspace } from "./seed";
import type { GroupBy, IssuePatch, NewIssueInput, OrderBy, ViewMode, Workspace } from "./types";

// ─────────────────────────────────────────────────────────────────────────────
// Data store
// ─────────────────────────────────────────────────────────────────────────────

interface HistoryEntry {
  ws: Workspace;
  label: string;
}

interface DataState {
  ws: Workspace;
  hydrated: boolean;
  past: HistoryEntry[];
  future: HistoryEntry[];
  /** true when the last save to localStorage failed (full, blocked, private mode…) */
  storageError: boolean;
  hydrate: () => void;
  /** Apply a change. Returns false (and shows a toast) if `fn` throws, e.g. on validation. */
  commit: (label: string, fn: (ws: Workspace) => Workspace) => boolean;
  undo: () => string | null;
  redo: () => string | null;
  replaceFromStorage: (ws: Workspace) => void;
  resetDemo: () => void;
}

export function loadWorkspace(): { ws: Workspace; recovered: boolean } {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return { ws: createSeedWorkspace(), recovered: false };
    const parsed: unknown = JSON.parse(raw);
    if (isValidWorkspace(parsed)) return { ws: parsed, recovered: false };
    return { ws: createSeedWorkspace(), recovered: true };
  } catch {
    return { ws: createSeedWorkspace(), recovered: true };
  }
}

export const useData = create<DataState>()((set, get) => ({
  ws: createSeedWorkspace(0),
  hydrated: false,
  past: [],
  future: [],
  storageError: false,

  hydrate: () => {
    if (get().hydrated) return;
    const { ws, recovered } = loadWorkspace();
    set({ ws, hydrated: true });
    if (recovered) toast("Saved data was unreadable, so the demo workspace was restored.", { tone: "error" });
  },

  commit: (label, fn) => {
    const prev = get().ws;
    let next: Workspace;
    try {
      next = fn(prev);
    } catch (e) {
      toast(e instanceof Error ? e.message : "Something went wrong", { tone: "error" });
      return false;
    }
    if (next === prev) return true;
    set((s) => ({
      ws: next,
      past: [...s.past, { ws: prev, label }].slice(-HISTORY_LIMIT),
      future: [],
    }));
    return true;
  },

  undo: () => {
    const { past, ws } = get();
    const last = past[past.length - 1];
    if (!last) return null;
    set((s) => ({ ws: last.ws, past: s.past.slice(0, -1), future: [{ ws, label: last.label }, ...s.future].slice(0, HISTORY_LIMIT) }));
    return last.label;
  },

  redo: () => {
    const { future, ws } = get();
    const nextEntry = future[0];
    if (!nextEntry) return null;
    set((s) => ({ ws: nextEntry.ws, future: s.future.slice(1), past: [...s.past, { ws, label: nextEntry.label }] }));
    return nextEntry.label;
  },

  replaceFromStorage: (ws) => set({ ws, past: [], future: [] }),

  resetDemo: () => {
    set((s) => ({ ws: createSeedWorkspace(), past: [...s.past, { ws: s.ws, label: "Reset demo data" }], future: [] }));
  },
}));

// ─────────────────────────────────────────────────────────────────────────────
// UI store
// ─────────────────────────────────────────────────────────────────────────────

export type MenuKind = "status" | "priority" | "assignee" | "labels" | "project";
export type MenuTarget = { type: "issues"; ids: string[] } | { type: "draft" };

export interface Draft extends NewIssueInput {
  createMore: boolean;
}

export interface Toast {
  id: number;
  text: string;
  tone: "info" | "success" | "error";
  undo?: boolean;
}

export interface ViewPrefs {
  mode: ViewMode;
  groupBy: GroupBy;
  orderBy: OrderBy;
  showCompleted: boolean;
}

export const DEFAULT_VIEW: ViewPrefs = { mode: "list", groupBy: "status", orderBy: "priority", showCompleted: true };

interface UIState {
  theme: "dark" | "light";
  views: Record<string, ViewPrefs>;
  sidebarCollapsed: boolean;

  paletteOpen: boolean;
  helpOpen: boolean;
  createOpen: boolean;
  mobileNavOpen: boolean;
  draft: Draft | null;
  menu: { kind: MenuKind; target: MenuTarget } | null;

  focusedId: string | null;
  selectedIds: string[];
  /** issue ids in the order the current list shows them (for J/K and "next issue") */
  visibleIds: string[];
  /** id of the issue whose page is open, if any */
  pageIssueId: string | null;
  /** last issue list visited, for "back" from an issue page */
  lastListUrl: string;
  toasts: Toast[];

  set: (p: Partial<UIState>) => void;
  setView: (scope: string, p: Partial<ViewPrefs>) => void;
  openCreate: (defaults?: Partial<NewIssueInput>) => void;
  closeCreate: (keepDraft?: boolean) => void;
  updateDraft: (p: Partial<Draft>) => void;
  openMenu: (kind: MenuKind, target: MenuTarget) => void;
  toggleSelected: (id: string) => void;
  clearSelection: () => void;
}

export const useUI = create<UIState>()(
  persist(
    (set, get) => ({
      theme: "dark",
      views: {},
      sidebarCollapsed: false,
      paletteOpen: false,
      helpOpen: false,
      createOpen: false,
      mobileNavOpen: false,
      draft: null,
      menu: null,
      focusedId: null,
      selectedIds: [],
      visibleIds: [],
      pageIssueId: null,
      lastListUrl: "/team/ENG",
      toasts: [],

      set: (p) => set(p),
      setView: (scope, p) => set((s) => ({ views: { ...s.views, [scope]: { ...DEFAULT_VIEW, ...s.views[scope], ...p } } })),

      openCreate: (defaults) => {
        const ws = useData.getState().ws;
        const cur = get().draft;
        // Keep an unfinished draft unless new defaults were passed in.
        const draft: Draft =
          cur && !defaults
            ? cur
            : {
                teamId: ws.teams[0].id,
                title: "",
                description: "",
                status: "todo",
                priority: 0,
                assigneeId: null,
                labelIds: [],
                projectId: null,
                parentId: null,
                dueDate: null,
                createMore: cur?.createMore ?? false,
                ...(cur && defaults ? { title: cur.title, description: cur.description } : {}),
                ...defaults,
              };
        set({ createOpen: true, draft, paletteOpen: false, menu: null });
      },
      closeCreate: (keepDraft = true) => set((s) => ({ createOpen: false, draft: keepDraft ? s.draft : null })),
      updateDraft: (p) => set((s) => (s.draft ? { draft: { ...s.draft, ...p } } : {})),
      openMenu: (kind, target) => set({ menu: { kind, target }, paletteOpen: false }),
      toggleSelected: (id) =>
        set((s) => ({ selectedIds: s.selectedIds.includes(id) ? s.selectedIds.filter((x) => x !== id) : [...s.selectedIds, id] })),
      clearSelection: () => set({ selectedIds: [] }),
    }),
    {
      name: "linear-clone:ui",
      storage: createJSONStorage(() => localStorage),
      partialize: (s) => ({ theme: s.theme, views: s.views, sidebarCollapsed: s.sidebarCollapsed }),
      skipHydration: true,
    },
  ),
);

export function viewPrefs(scope: string): ViewPrefs {
  return { ...DEFAULT_VIEW, ...useUI.getState().views[scope] };
}

// ─────────────────────────────────────────────────────────────────────────────
// Toasts
// ─────────────────────────────────────────────────────────────────────────────

let toastId = 0;
export function toast(text: string, opts: { tone?: Toast["tone"]; undo?: boolean } = {}) {
  const id = ++toastId;
  const t: Toast = { id, text, tone: opts.tone ?? "info", undo: opts.undo };
  useUI.setState((s) => ({ toasts: [...s.toasts.slice(-2), t] }));
  setTimeout(() => useUI.setState((s) => ({ toasts: s.toasts.filter((x) => x.id !== id) })), opts.undo ? 6000 : 4000);
}

export function dismissToast(id: number) {
  useUI.setState((s) => ({ toasts: s.toasts.filter((x) => x.id !== id) }));
}

// ─────────────────────────────────────────────────────────────────────────────
// Shared actions (used by shortcuts, menus, palette and buttons)
// ─────────────────────────────────────────────────────────────────────────────

export const actions = {
  update(ids: string[], patch: IssuePatch, label: string) {
    if (!ids.length) return;
    const ok = useData.getState().commit(label, (ws) => model.updateIssues(ws, ids, patch));
    if (ok && ids.length > 1) toast(`${label} on ${ids.length} issues`, { undo: true });
  },
  toggleLabel(ids: string[], labelId: string) {
    if (!ids.length) return;
    useData.getState().commit("Update labels", (ws) => model.toggleLabel(ws, ids, labelId));
  },
  remove(ids: string[]) {
    if (!ids.length) return;
    const ok = useData.getState().commit("Delete", (ws) => model.deleteIssues(ws, ids));
    if (ok) {
      const ui = useUI.getState();
      ui.set({ selectedIds: ui.selectedIds.filter((x) => !ids.includes(x)), focusedId: ids.includes(ui.focusedId ?? "") ? null : ui.focusedId });
      toast(ids.length === 1 ? "Issue deleted" : `${ids.length} issues deleted`, { undo: true });
    }
  },
  undo() {
    const label = useData.getState().undo();
    toast(label ? `Undid: ${label}` : "Nothing to undo");
  },
  redo() {
    const label = useData.getState().redo();
    toast(label ? `Redid: ${label}` : "Nothing to redo");
  },
  toggleTheme() {
    const ui = useUI.getState();
    const theme = ui.theme === "dark" ? "light" : "dark";
    ui.set({ theme });
    document.documentElement.dataset.theme = theme;
  },
};

/**
 * Which issues does a shortcut like S / P / A / L act on?
 * Selected issues first, then the focused issue, then the issue page being viewed.
 */
export function targetIds(): string[] {
  const ui = useUI.getState();
  const pageIssueId = ui.pageIssueId;
  const ws = useData.getState().ws;
  const sel = ui.selectedIds.filter((id) => ws.issues[id]);
  if (sel.length) return sel;
  if (ui.focusedId && ws.issues[ui.focusedId]) return [ui.focusedId];
  if (pageIssueId && ws.issues[pageIssueId]) return [pageIssueId];
  return [];
}
