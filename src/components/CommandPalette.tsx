"use client";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { fuzzyScore, identifier } from "@/lib/model";
import { actions, targetIds, toast, useData, useUI, type MenuKind } from "@/lib/store";
import { Icon, StatusIcon } from "./icons";
import { Kbd, Modal, cx } from "./ui";

interface Command {
  id: string;
  label: string;
  section: string;
  icon: React.ReactNode;
  keys?: string[];
  keywords?: string;
  run: () => void;
}

export function CommandPalette() {
  const open = useUI((s) => s.paletteOpen);
  if (!open) return null;
  return <Palette />;
}

function Palette() {
  const router = useRouter();
  const ws = useData((s) => s.ws);
  const [q, setQ] = useState("");
  const [active, setActive] = useState(0);
  const listRef = useRef<HTMLDivElement>(null);
  const close = () => useUI.getState().set({ paletteOpen: false });

  // Captured once when the palette opens, so the context doesn't change while typing
  const [ctxIds] = useState(() => targetIds());

  const commands = useMemo<Command[]>(() => {
    const ui = useUI.getState();
    const list: Command[] = [];
    const ctxLabel = ctxIds.length === 1 ? identifier(ws, ws.issues[ctxIds[0]]) : `${ctxIds.length} issues`;
    if (ctxIds.length) {
      const menu = (kind: MenuKind, label: string, icon: React.ReactNode, key: string): Command => ({
        id: `ctx-${kind}`,
        label: `${label}…`,
        section: `Issue · ${ctxLabel}`,
        icon,
        keys: [key],
        run: () => ui.openMenu(kind, { type: "issues", ids: ctxIds }),
      });
      list.push(
        menu("status", "Change status", <StatusIcon status="in_progress" />, "S"),
        menu("priority", "Set priority", <Icon.Filter size={14} />, "P"),
        menu("assignee", "Assign to", <Icon.User size={14} />, "A"),
        menu("labels", "Change labels", <Icon.Tag size={14} />, "L"),
        menu("project", "Move to project", <Icon.Box size={14} />, "⇧P"),
        {
          id: "ctx-me",
          label: "Assign to me",
          section: `Issue · ${ctxLabel}`,
          icon: <Icon.User size={14} />,
          keys: ["I"],
          run: () => actions.update(ctxIds, { assigneeId: ws.currentUserId }, "Assign to me"),
        },
        {
          id: "ctx-delete",
          label: ctxIds.length === 1 ? "Delete issue" : `Delete ${ctxIds.length} issues`,
          section: `Issue · ${ctxLabel}`,
          icon: <Icon.Trash size={14} />,
          keys: ["⌘", "⌫"],
          run: () => actions.remove(ctxIds),
        },
      );
      if (ctxIds.length === 1) {
        list.push({
          id: "ctx-copy",
          label: "Copy issue link",
          section: `Issue · ${ctxLabel}`,
          icon: <Icon.Link size={14} />,
          run: () => {
            const url = `${window.location.origin}/issue/${ctxLabel}`;
            navigator.clipboard?.writeText(url).then(
              () => toast("Link copied", { tone: "success" }),
              () => toast("Couldn't copy the link", { tone: "error" }),
            );
          },
        });
      }
    }

    list.push(
      { id: "create", label: "Create new issue", section: "Actions", icon: <Icon.Compose size={14} />, keys: ["C"], run: () => ui.openCreate() },
      {
        id: "view",
        label: "Toggle list / board view",
        section: "Actions",
        icon: <Icon.Board size={14} />,
        keys: ["⌘", "B"],
        keywords: "layout kanban",
        run: () => window.dispatchEvent(new Event("lc:toggle-view")),
      },
      { id: "undo", label: "Undo", section: "Actions", icon: <Icon.Undo size={14} />, keys: ["⌘", "Z"], run: actions.undo },
      { id: "redo", label: "Redo", section: "Actions", icon: <Icon.Undo size={14} className="-scale-x-100" />, keys: ["⌘", "⇧", "Z"], run: actions.redo },
      {
        id: "theme",
        label: ui.theme === "dark" ? "Switch to light theme" : "Switch to dark theme",
        section: "Actions",
        icon: ui.theme === "dark" ? <Icon.Sun size={14} /> : <Icon.Moon size={14} />,
        keywords: "theme appearance dark light",
        run: actions.toggleTheme,
      },
      { id: "help", label: "Keyboard shortcuts", section: "Actions", icon: <Icon.Keyboard size={14} />, keys: ["?"], run: () => ui.set({ helpOpen: true }) },
      {
        id: "reset",
        label: "Reset demo data",
        section: "Actions",
        icon: <Icon.Reset size={14} />,
        run: () => {
          useData.getState().resetDemo();
          toast("Demo data restored", { undo: true });
        },
      },
      { id: "go-my", label: "Go to My issues", section: "Navigation", icon: <Icon.Target size={14} />, keys: ["G", "M"], run: () => router.push("/my-issues") },
      { id: "go-projects", label: "Go to Projects", section: "Navigation", icon: <Icon.Box size={14} />, keys: ["G", "P"], run: () => router.push("/projects") },
      ...ws.teams.map((t, n) => ({
        id: `go-${t.key}`,
        label: `Go to ${t.name} issues`,
        section: "Navigation",
        icon: <span className="flex h-3.5 w-3.5 items-center justify-center rounded text-[8px] font-bold text-white" style={{ background: t.color }}>{t.key[0]}</span>,
        keys: n === 0 ? ["G", "I"] : undefined,
        keywords: t.key,
        run: () => router.push(`/team/${t.key}`),
      })),
    );

    // Issues: recent ones when empty, fuzzy matches when typing
    const all = Object.values(ws.issues);
    const issueCmds = (q.trim()
      ? all
          .map((i) => ({ i, s: fuzzyScore(q, `${identifier(ws, i)} ${i.title}`) }))
          .filter((x) => x.s >= 0)
          .sort((a, b) => b.s - a.s)
          .slice(0, 8)
          .map((x) => x.i)
      : [...all].sort((a, b) => b.updatedAt - a.updatedAt).slice(0, 4)
    ).map<Command>((i) => ({
      id: `issue-${i.id}`,
      label: i.title,
      section: q.trim() ? "Issues" : "Recent issues",
      icon: <StatusIcon status={i.status} />,
      keys: undefined,
      keywords: identifier(ws, i),
      run: () => router.push(`/issue/${identifier(ws, i)}`),
    }));

    if (!q.trim()) return [...list, ...issueCmds];
    const scored = list
      .map((c) => ({ c, s: fuzzyScore(q, `${c.label} ${c.keywords ?? ""}`) }))
      .filter((x) => x.s >= 0)
      .sort((a, b) => b.s - a.s)
      .map((x) => x.c);
    return [...scored, ...issueCmds];
  }, [ws, q, ctxIds, router]);

  useEffect(() => setActive(0), [q]);
  useEffect(() => {
    listRef.current?.querySelector<HTMLElement>(`[data-index="${active}"]`)?.scrollIntoView({ block: "nearest" });
  }, [active]);

  const run = (c: Command) => {
    close();
    // let the palette unmount before opening a picker/modal
    setTimeout(c.run, 0);
  };

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActive((a) => Math.min(a + 1, commands.length - 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActive((a) => Math.max(a - 1, 0));
    } else if (e.key === "Enter") {
      e.preventDefault();
      const c = commands[active];
      if (c) run(c);
    }
  };

  let lastSection = "";
  return (
    <Modal onClose={close} className="max-w-[620px] overflow-hidden" labelledBy="palette-label">
      <span id="palette-label" className="sr-only">
        Command menu
      </span>
      {ctxIds.length > 0 && (
        <div className="px-4 pt-3">
          <span className="inline-flex items-center rounded-md bg-surface-2 px-2 py-0.5 text-[11px] text-fg-muted">
            {ctxIds.length === 1
              ? `${identifier(ws, ws.issues[ctxIds[0]])} — ${ws.issues[ctxIds[0]].title}`
              : `${ctxIds.length} issues selected`}
          </span>
        </div>
      )}
      <div className="flex items-center gap-2 border-b border-line px-4">
        <input
          data-autofocus
          value={q}
          onChange={(e) => setQ(e.target.value)}
          onKeyDown={onKeyDown}
          placeholder="Type a command or search issues…"
          className="h-12 flex-1 bg-transparent text-[15px] text-fg outline-none placeholder:text-fg-subtle"
          role="combobox"
          aria-expanded="true"
          aria-controls="palette-list"
          aria-activedescendant={commands[active] ? `cmd-${commands[active].id}` : undefined}
        />
      </div>
      <div ref={listRef} id="palette-list" role="listbox" className="max-h-[min(420px,60vh)] overflow-y-auto p-1.5">
        {commands.length === 0 && (
          <div className="px-3 py-10 text-center text-fg-subtle">
            No results for <span className="text-fg-muted">“{q}”</span>
          </div>
        )}
        {commands.map((c, idx) => {
          const header = c.section !== lastSection ? c.section : null;
          lastSection = c.section;
          return (
            <div key={c.id}>
              {header && <div className="px-2.5 pb-1 pt-2.5 text-[11px] font-medium text-fg-subtle">{header}</div>}
              <div
                id={`cmd-${c.id}`}
                data-index={idx}
                role="option"
                aria-selected={idx === active}
                onMouseMove={() => setActive(idx)}
                onClick={() => run(c)}
                className={cx(
                  "flex h-10 cursor-pointer items-center gap-3 rounded-md px-2.5 text-[13px]",
                  idx === active ? "bg-active text-fg" : "text-fg-muted",
                )}
              >
                <span className="flex w-4 justify-center text-fg-subtle">{c.icon}</span>
                {c.id.startsWith("issue-") && <span className="w-14 shrink-0 text-[12px] text-fg-subtle">{c.keywords}</span>}
                <span className="flex-1 truncate">{c.label}</span>
                {c.keys && (
                  <span className="flex gap-1">
                    {c.keys.map((k) => (
                      <Kbd key={k}>{k}</Kbd>
                    ))}
                  </span>
                )}
              </div>
            </div>
          );
        })}
      </div>
      <div className="flex items-center gap-3 border-t border-line px-4 py-2 text-[11px] text-fg-subtle">
        <span className="flex items-center gap-1">
          <Kbd>↑</Kbd>
          <Kbd>↓</Kbd> navigate
        </span>
        <span className="flex items-center gap-1">
          <Kbd>↵</Kbd> run
        </span>
        <span className="flex items-center gap-1">
          <Kbd>esc</Kbd> close
        </span>
      </div>
    </Modal>
  );
}
