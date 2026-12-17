"use client";
import { useUI } from "@/lib/store";
import { Icon } from "./icons";
import { Kbd, Modal } from "./ui";

const GROUPS: { title: string; items: [string, string[]][] }[] = [
  {
    title: "General",
    items: [
      ["Command menu", ["⌘", "K"]],
      ["Create issue", ["C"]],
      ["Search / filter issues", ["/"]],
      ["Keyboard shortcuts", ["?"]],
      ["Undo", ["⌘", "Z"]],
      ["Redo", ["⌘", "⇧", "Z"]],
      ["Toggle sidebar", ["["]],
    ],
  },
  {
    title: "Navigation",
    items: [
      ["Go to team issues", ["G", "I"]],
      ["Go to My issues", ["G", "M"]],
      ["Go to Projects", ["G", "P"]],
      ["Toggle list / board", ["⌘", "B"]],
    ],
  },
  {
    title: "Issue list",
    items: [
      ["Move down / up", ["J", "K"]],
      ["Open focused issue", ["↵"]],
      ["Select / deselect", ["X"]],
      ["Select all", ["⌘", "A"]],
      ["Clear selection", ["Esc"]],
    ],
  },
  {
    title: "Edit focused or selected issues",
    items: [
      ["Change status", ["S"]],
      ["Set priority", ["P"]],
      ["Assign", ["A"]],
      ["Assign to me", ["I"]],
      ["Labels", ["L"]],
      ["Move to project", ["⇧", "P"]],
      ["Delete", ["⌘", "⌫"]],
    ],
  },
  {
    title: "Issue page",
    items: [
      ["Next / previous issue", ["J", "K"]],
      ["Back to list", ["Esc"]],
      ["Edit title", ["E"]],
      ["Comment", ["M"]],
    ],
  },
];

export function ShortcutsHelp() {
  const open = useUI((s) => s.helpOpen);
  if (!open) return null;
  const close = () => useUI.getState().set({ helpOpen: false });
  return (
    <Modal onClose={close} className="max-w-[720px]" labelledBy="help-title" align="center">
      <div className="flex items-center justify-between border-b border-line px-5 py-3.5">
        <h2 id="help-title" className="text-[14px] font-medium">
          Keyboard shortcuts
        </h2>
        <button aria-label="Close" onClick={close} className="rounded p-1 text-fg-subtle hover:bg-hover hover:text-fg">
          <Icon.Close size={14} />
        </button>
      </div>
      <div className="grid max-h-[70vh] gap-x-8 gap-y-5 overflow-y-auto p-5 sm:grid-cols-2">
        {GROUPS.map((g) => (
          <section key={g.title}>
            <h3 className="mb-2 text-[11px] font-medium uppercase tracking-wide text-fg-subtle">{g.title}</h3>
            <ul className="space-y-1.5">
              {g.items.map(([label, keys]) => (
                <li key={label} className="flex items-center justify-between gap-3 text-[13px] text-fg-muted">
                  <span>{label}</span>
                  <span className="flex gap-1">
                    {keys.map((k, i) => (
                      <Kbd key={i}>{k}</Kbd>
                    ))}
                  </span>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
      <p className="border-t border-line px-5 py-2.5 text-[11px] text-fg-subtle">⌘ means Ctrl on Windows and Linux.</p>
    </Modal>
  );
}
