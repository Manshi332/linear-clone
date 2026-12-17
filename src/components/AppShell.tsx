"use client";
import { useRouter } from "next/navigation";
import { useEffect, useRef } from "react";
import { useHotkeys } from "@/hooks/useHotkeys";
import { STORAGE_KEY } from "@/lib/constants";
import { isValidWorkspace } from "@/lib/model";
import { actions, targetIds, toast, useData, useUI } from "@/lib/store";
import { CommandPalette } from "./CommandPalette";
import { CreateIssueModal } from "./CreateIssueModal";
import { PropertyMenu } from "./PropertyMenu";
import { ShortcutsHelp } from "./ShortcutsHelp";
import { Sidebar } from "./Sidebar";
import { Toasts } from "./Toasts";

/** Loads saved data, keeps it saved, syncs tabs, and owns the global shortcuts. */
function usePersistence() {
  useEffect(() => {
    useUI.persist.rehydrate();
    useData.getState().hydrate();
    document.documentElement.dataset.theme = useUI.getState().theme;

    let timer: ReturnType<typeof setTimeout> | null = null;
    let skipNext = false;
    let warned = false;

    const unsub = useData.subscribe((s, prev) => {
      if (!s.hydrated || s.ws === prev.ws) return;
      if (skipNext) {
        skipNext = false;
        return;
      }
      if (timer) clearTimeout(timer);
      timer = setTimeout(() => {
        try {
          window.localStorage.setItem(STORAGE_KEY, JSON.stringify(useData.getState().ws));
          if (useData.getState().storageError) useData.setState({ storageError: false });
        } catch {
          useData.setState({ storageError: true });
          if (!warned) {
            warned = true;
            toast("Couldn't save to this browser (storage full or blocked). Changes are kept until you close the tab.", { tone: "error" });
          }
        }
      }, 150);
    });

    // Another tab changed the data → load it here too.
    const onStorage = (e: StorageEvent) => {
      if (e.key !== STORAGE_KEY || !e.newValue) return;
      try {
        const parsed: unknown = JSON.parse(e.newValue);
        if (isValidWorkspace(parsed)) {
          skipNext = true;
          useData.getState().replaceFromStorage(parsed);
        }
      } catch {
        /* ignore bad data from other tabs */
      }
    };
    window.addEventListener("storage", onStorage);
    return () => {
      unsub();
      window.removeEventListener("storage", onStorage);
      if (timer) clearTimeout(timer);
    };
  }, []);
}

function useGlobalShortcuts() {
  const router = useRouter();
  const blocked = useUI((s) => s.paletteOpen || s.createOpen || !!s.menu || s.helpOpen);
  const gPressed = useRef(0);

  const openMenuOnTargets = (kind: "status" | "priority" | "assignee" | "labels" | "project") => {
    const ids = targetIds();
    if (!ids.length) {
      toast("Focus or select an issue first (J/K to move, X to select)");
      return;
    }
    useUI.getState().openMenu(kind, { type: "issues", ids });
  };

  const afterG = (fn: () => void) => () => {
    if (Date.now() - gPressed.current < 1200) {
      gPressed.current = 0;
      fn();
      return true;
    }
    return false;
  };

  useHotkeys(
    {
      "mod+k": () => useUI.getState().set({ paletteOpen: true }),
      c: () => useUI.getState().openCreate(),
      "?": () => useUI.getState().set({ helpOpen: true }),
      "mod+z": actions.undo,
      "mod+shift+z": actions.redo,
      "mod+y": actions.redo,
      "[": () => useUI.getState().set({ sidebarCollapsed: !useUI.getState().sidebarCollapsed }),
      g: () => {
        gPressed.current = Date.now();
      },
      i: () => {
        if (afterG(() => router.push(`/team/${useData.getState().ws.teams[0].key}`))()) return;
        const ids = targetIds();
        if (ids.length) actions.update(ids, { assigneeId: useData.getState().ws.currentUserId }, "Assign to me");
      },
      m: () => {
        if (afterG(() => router.push("/my-issues"))()) return;
        window.dispatchEvent(new Event("lc:comment"));
      },
      p: () => {
        if (afterG(() => router.push("/projects"))()) return;
        openMenuOnTargets("priority");
      },
      s: () => openMenuOnTargets("status"),
      a: () => openMenuOnTargets("assignee"),
      l: () => openMenuOnTargets("labels"),
      "shift+p": () => openMenuOnTargets("project"),
      "mod+Backspace": () => {
        const ids = targetIds();
        if (ids.length) actions.remove(ids);
      },
      Delete: () => {
        const ids = targetIds();
        if (ids.length) actions.remove(ids);
      },
    },
    !blocked,
  );
}

export function AppShell({ children }: { children: React.ReactNode }) {
  usePersistence();
  useGlobalShortcuts();
  const hydrated = useData((s) => s.hydrated);

  return (
    <div className="flex h-dvh overflow-hidden">
      <Sidebar />
      <main className="flex min-w-0 flex-1 flex-col bg-bg md:m-2 md:ml-0 md:rounded-lg md:border md:border-line">
        {hydrated ? children : <LoadingSkeleton />}
      </main>
      <CommandPalette />
      <CreateIssueModal />
      <PropertyMenu />
      <ShortcutsHelp />
      <Toasts />
    </div>
  );
}

function LoadingSkeleton() {
  return (
    <div aria-busy="true" aria-label="Loading" className="flex-1">
      <div className="flex h-11 items-center gap-3 border-b border-line px-4">
        <div className="skeleton h-4 w-28" />
        <div className="skeleton ml-auto h-6 w-20" />
      </div>
      <div className="space-y-px p-2">
        {Array.from({ length: 12 }).map((_, i) => (
          <div key={i} className="flex h-10 items-center gap-3 px-3">
            <div className="skeleton h-3.5 w-3.5 rounded-full" />
            <div className="skeleton h-3 w-12" />
            <div className="skeleton h-3" style={{ width: `${30 + ((i * 37) % 40)}%` }} />
            <div className="skeleton ml-auto h-4 w-4 rounded-full" />
          </div>
        ))}
      </div>
    </div>
  );
}
