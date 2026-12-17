"use client";
import { useMemo, useRef, useState, useEffect } from "react";
import { fuzzyScore } from "@/lib/model";
import { Icon } from "./icons";
import { Kbd, Modal, cx } from "./ui";

export interface PickerItem {
  id: string;
  label: string;
  icon?: React.ReactNode;
  hint?: string;
  /** single key that picks this item when the search box is empty */
  shortcut?: string;
  checked?: boolean;
}

/** Keyboard-driven list picker used for status, priority, assignee, labels and project. */
export function Picker({
  title,
  items,
  onSelect,
  onClose,
  multi = false,
  placeholder,
}: {
  title: string;
  items: PickerItem[];
  onSelect: (id: string) => void;
  onClose: () => void;
  multi?: boolean;
  placeholder?: string;
}) {
  const [q, setQ] = useState("");
  const [active, setActive] = useState(() => Math.max(0, items.findIndex((i) => i.checked)));
  const listRef = useRef<HTMLDivElement>(null);

  const filtered = useMemo(() => {
    if (!q.trim()) return items;
    return items
      .map((i) => ({ i, s: fuzzyScore(q, i.label) }))
      .filter((x) => x.s >= 0)
      .sort((a, b) => b.s - a.s)
      .map((x) => x.i);
  }, [q, items]);

  useEffect(() => setActive((a) => Math.min(a, Math.max(0, filtered.length - 1))), [filtered.length]);
  useEffect(() => {
    listRef.current?.querySelector<HTMLElement>(`[data-index="${active}"]`)?.scrollIntoView({ block: "nearest" });
  }, [active]);

  const pick = (id: string) => {
    onSelect(id);
    if (!multi) onClose();
  };

  const onKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "ArrowDown" || (e.ctrlKey && e.key === "n")) {
      e.preventDefault();
      setActive((a) => (a + 1) % Math.max(1, filtered.length));
    } else if (e.key === "ArrowUp" || (e.ctrlKey && e.key === "p")) {
      e.preventDefault();
      setActive((a) => (a - 1 + filtered.length) % Math.max(1, filtered.length));
    } else if (e.key === "Enter") {
      e.preventDefault();
      const item = filtered[active];
      if (item) pick(item.id);
    } else if (!q && e.key.length === 1 && !e.metaKey && !e.ctrlKey) {
      const hit = items.find((i) => i.shortcut === e.key);
      if (hit) {
        e.preventDefault();
        pick(hit.id);
      }
    }
  };

  return (
    <Modal onClose={onClose} className="max-w-[440px] overflow-hidden" labelledBy="picker-title">
      <div className="flex items-center gap-2 border-b border-line px-3.5">
        <span id="picker-title" className="sr-only">
          {title}
        </span>
        <Icon.Search size={15} className="text-fg-subtle" />
        <input
          data-autofocus
          value={q}
          onChange={(e) => setQ(e.target.value)}
          onKeyDown={onKeyDown}
          placeholder={placeholder ?? `${title}…`}
          className="h-11 flex-1 bg-transparent text-[14px] text-fg outline-none placeholder:text-fg-subtle"
          role="combobox"
          aria-expanded="true"
          aria-controls="picker-list"
          aria-activedescendant={filtered[active] ? `picker-${filtered[active].id}` : undefined}
        />
        {multi && <span className="text-[11px] text-fg-subtle">Enter to toggle · Esc to close</span>}
      </div>
      <div ref={listRef} id="picker-list" role="listbox" aria-multiselectable={multi} className="max-h-[320px] overflow-y-auto p-1.5">
        {filtered.length === 0 && <div className="px-3 py-6 text-center text-fg-subtle">No matches</div>}
        {filtered.map((item, idx) => (
          <div
            key={item.id}
            id={`picker-${item.id}`}
            data-index={idx}
            role="option"
            aria-selected={item.checked ?? false}
            onMouseMove={() => setActive(idx)}
            onClick={() => pick(item.id)}
            className={cx(
              "flex h-9 cursor-pointer items-center gap-2.5 rounded-md px-2.5 text-[13px]",
              idx === active ? "bg-active text-fg" : "text-fg-muted",
            )}
          >
            {multi && (
              <span
                className={cx(
                  "flex h-3.5 w-3.5 items-center justify-center rounded-[4px] border",
                  item.checked ? "border-accent bg-accent text-white" : "border-line-strong",
                )}
              >
                {item.checked && <Icon.Check size={10} />}
              </span>
            )}
            {item.icon}
            <span className="flex-1 truncate">{item.label}</span>
            {item.hint && <span className="text-[12px] text-fg-subtle">{item.hint}</span>}
            {!multi && item.checked && <Icon.Check size={14} className="text-fg-muted" />}
            {item.shortcut && <Kbd>{item.shortcut}</Kbd>}
          </div>
        ))}
      </div>
    </Modal>
  );
}
