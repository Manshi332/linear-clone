"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { STATUS_BY_ID } from "@/lib/constants";
import { actions, toast, useData, useUI } from "@/lib/store";
import { AppMark, Avatar, Icon } from "./icons";
import { Kbd, cx } from "./ui";

function NavLink({ href, icon, label, count, active }: { href: string; icon: React.ReactNode; label: string; count?: number; active: boolean }) {
  return (
    <Link
      href={href}
      onClick={() => useUI.getState().set({ mobileNavOpen: false })}
      aria-current={active ? "page" : undefined}
      className={cx(
        "flex h-7 items-center gap-2.5 rounded-md px-2 text-[13px] transition-colors",
        active ? "bg-active text-fg" : "text-fg-muted hover:bg-hover hover:text-fg",
      )}
    >
      <span className="flex w-4 justify-center">{icon}</span>
      <span className="flex-1 truncate">{label}</span>
      {count !== undefined && count > 0 && <span className="text-[11px] text-fg-subtle">{count}</span>}
    </Link>
  );
}

export function SidebarContent() {
  const pathname = usePathname();
  const ws = useData((s) => s.ws);
  const theme = useUI((s) => s.theme);
  const [openTeams, setOpenTeams] = useState<Record<string, boolean>>({});
  const me = ws.users.find((u) => u.id === ws.currentUserId);
  const myOpen = Object.values(ws.issues).filter((i) => i.assigneeId === ws.currentUserId && !STATUS_BY_ID[i.status].closed).length;

  return (
    <div className="flex h-full flex-col">
      <div className="flex items-center gap-2 px-3 pb-2 pt-3">
        <div className="flex min-w-0 flex-1 items-center gap-2 rounded-md px-1.5 py-1">
          <AppMark size={20} />
          <span className="truncate text-[13px] font-semibold text-fg">Acme Labs</span>
        </div>
        <button
          aria-label="Search (Ctrl/⌘ K)"
          title="Search  ⌘K"
          onClick={() => useUI.getState().set({ paletteOpen: true, mobileNavOpen: false })}
          className="rounded-md p-1.5 text-fg-muted hover:bg-hover hover:text-fg"
        >
          <Icon.Search size={15} />
        </button>
        <button
          aria-label="New issue (C)"
          title="New issue  C"
          onClick={() => {
            useUI.getState().set({ mobileNavOpen: false });
            useUI.getState().openCreate();
          }}
          className="rounded-md border border-line-strong bg-surface-2 p-1.5 text-fg-muted shadow-sm hover:text-fg"
        >
          <Icon.Compose size={15} />
        </button>
      </div>

      <nav className="flex-1 space-y-4 overflow-y-auto px-2 pb-4" aria-label="Main">
        <div className="space-y-px">
          <NavLink href="/my-issues" icon={<Icon.Target size={15} />} label="My issues" count={myOpen} active={pathname === "/my-issues"} />
          <NavLink href="/projects" icon={<Icon.Box size={15} />} label="Projects" active={pathname.startsWith("/projects")} />
        </div>

        <div>
          <div className="px-2 pb-1 text-[11px] font-medium text-fg-subtle">Your teams</div>
          {ws.teams.map((t) => {
            const isOpen = openTeams[t.id] ?? true;
            const base = `/team/${t.key}`;
            return (
              <div key={t.id} className="mb-1">
                <button
                  onClick={() => setOpenTeams((s) => ({ ...s, [t.id]: !isOpen }))}
                  aria-expanded={isOpen}
                  className="flex h-7 w-full items-center gap-2 rounded-md px-2 text-[13px] text-fg-muted hover:bg-hover hover:text-fg"
                >
                  <span className="flex h-4 w-4 items-center justify-center rounded text-[9px] font-bold text-white" style={{ background: t.color }}>
                    {t.key[0]}
                  </span>
                  <span className="flex-1 truncate text-left">{t.name}</span>
                  <Icon.ChevronDown size={12} className={cx("text-fg-subtle transition-transform", !isOpen && "-rotate-90")} />
                </button>
                {isOpen && (
                  <div className="ml-3 space-y-px border-l border-line pl-2">
                    <NavLink href={base} icon={<Icon.Layers size={14} />} label="Issues" active={pathname === base} />
                    <NavLink
                      href={`/projects?team=${t.key}`}
                      icon={<Icon.Box size={14} />}
                      label="Projects"
                      active={false}
                    />
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </nav>

      <div className="space-y-1 border-t border-line p-2">
        <div className="flex items-center gap-1">
          <div className="flex min-w-0 flex-1 items-center gap-2 px-2 py-1">
            <Avatar user={me} size={20} />
            <span className="truncate text-[12px] text-fg-muted">{me?.name}</span>
          </div>
          <button
            aria-label={theme === "dark" ? "Switch to light theme" : "Switch to dark theme"}
            title="Toggle theme"
            onClick={actions.toggleTheme}
            className="rounded-md p-1.5 text-fg-muted hover:bg-hover hover:text-fg"
          >
            {theme === "dark" ? <Icon.Sun size={15} /> : <Icon.Moon size={15} />}
          </button>
          <button
            aria-label="Keyboard shortcuts (?)"
            title="Keyboard shortcuts  ?"
            onClick={() => useUI.getState().set({ helpOpen: true, mobileNavOpen: false })}
            className="rounded-md p-1.5 text-fg-muted hover:bg-hover hover:text-fg"
          >
            <Icon.Keyboard size={15} />
          </button>
          <button
            aria-label="Reset demo data"
            title="Reset demo data"
            onClick={() => {
              useData.getState().resetDemo();
              toast("Demo data restored", { undo: true });
            }}
            className="rounded-md p-1.5 text-fg-muted hover:bg-hover hover:text-fg"
          >
            <Icon.Reset size={15} />
          </button>
        </div>
        <p className="px-2 pb-1 text-[10.5px] leading-snug text-fg-subtle">
          Clone Hackathon build · educational project, not affiliated with Linear. Press <Kbd className="h-4 min-w-4 text-[10px]">?</Kbd> for shortcuts.
        </p>
      </div>
    </div>
  );
}

export function Sidebar() {
  const collapsed = useUI((s) => s.sidebarCollapsed);
  const mobileOpen = useUI((s) => s.mobileNavOpen);
  return (
    <>
      <aside
        className={cx("hidden h-full w-[244px] shrink-0 border-r border-line bg-panel md:block", collapsed && "md:hidden")}
        aria-label="Sidebar"
      >
        <SidebarContent />
      </aside>
      {mobileOpen && (
        <div className="fixed inset-0 z-40 md:hidden" role="dialog" aria-modal="true" aria-label="Navigation">
          <div className="anim-fade absolute inset-0 bg-black/50" onClick={() => useUI.getState().set({ mobileNavOpen: false })} />
          <aside className="anim-drawer absolute inset-y-0 left-0 w-[280px] max-w-[85vw] border-r border-line bg-panel shadow-pop">
            <SidebarContent />
          </aside>
        </div>
      )}
    </>
  );
}
