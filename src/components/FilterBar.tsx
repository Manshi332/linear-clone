"use client";
import { useState } from "react";
import { PRIORITIES, STATUSES } from "@/lib/constants";
import { hasActiveFilters } from "@/lib/model";
import { useData } from "@/lib/store";
import type { Filters, Priority, StatusId } from "@/lib/types";
import { Avatar, Icon, PriorityIcon, StatusIcon } from "./icons";
import { Picker, type PickerItem } from "./Picker";
import { Popover } from "./Popover";
import { Kbd, cx } from "./ui";

type Field = "status" | "priority" | "assignee" | "label" | "project";

const FIELD_NAMES: Record<Field, string> = {
  status: "Status",
  priority: "Priority",
  assignee: "Assignee",
  label: "Labels",
  project: "Project",
};

export function FilterBar({
  filters,
  setFilters,
  hide = [],
  searchRef,
}: {
  filters: Filters;
  setFilters: (f: Filters) => void;
  hide?: Field[];
  searchRef: React.RefObject<HTMLInputElement | null>;
}) {
  const ws = useData((s) => s.ws);
  const [menuOpen, setMenuOpen] = useState(false);
  const [field, setField] = useState<Field | null>(null);

  const options = (f: Field): PickerItem[] => {
    const has = (v: string) => (filters[f] as (string | number)[]).map(String).includes(v);
    switch (f) {
      case "status":
        return STATUSES.map((s) => ({ id: s.id, label: s.name, icon: <StatusIcon status={s.id} />, checked: has(s.id) }));
      case "priority":
        return [1, 2, 3, 4, 0].map((p) => ({
          id: String(p),
          label: PRIORITIES[p].name,
          icon: <PriorityIcon priority={p as Priority} />,
          checked: has(String(p)),
        }));
      case "assignee":
        return [
          { id: "none", label: "No assignee", icon: <Avatar user={null} />, checked: has("none") },
          ...ws.users.map((u) => ({ id: u.id, label: u.name, icon: <Avatar user={u} />, checked: has(u.id) })),
        ];
      case "label":
        return ws.labels.map((l) => ({
          id: l.id,
          label: l.name,
          icon: <span className="h-2.5 w-2.5 rounded-full" style={{ background: l.color }} />,
          checked: has(l.id),
        }));
      case "project":
        return [
          { id: "none", label: "No project", icon: <Icon.Box size={14} />, checked: has("none") },
          ...ws.projects.map((p) => ({ id: p.id, label: p.name, icon: <Icon.Box size={14} />, checked: has(p.id) })),
        ];
    }
  };

  const toggle = (f: Field, id: string) => {
    const cur = (filters[f] as (string | number)[]).map(String);
    const next = cur.includes(id) ? cur.filter((x) => x !== id) : [...cur, id];
    setFilters({
      ...filters,
      [f]: f === "priority" ? next.map(Number) : next,
    } as Filters);
  };

  const describe = (f: Field): string => {
    const vals = (filters[f] as (string | number)[]).map(String);
    const names = vals.map((v) => {
      if (f === "status") return STATUSES.find((s) => s.id === (v as StatusId))?.name ?? v;
      if (f === "priority") return PRIORITIES[Number(v) as Priority]?.name ?? v;
      if (v === "none") return f === "assignee" ? "No assignee" : "No project";
      if (f === "assignee") return ws.users.find((u) => u.id === v)?.name ?? "Unknown";
      if (f === "label") return ws.labels.find((l) => l.id === v)?.name ?? "Unknown";
      return ws.projects.find((p) => p.id === v)?.name ?? "Unknown";
    });
    return names.length > 2 ? `${names.slice(0, 2).join(", ")} +${names.length - 2}` : names.join(", ");
  };

  const fields = (Object.keys(FIELD_NAMES) as Field[]).filter((f) => !hide.includes(f));
  const active = fields.filter((f) => (filters[f] as unknown[]).length > 0);

  return (
    <div className="flex min-h-11 flex-wrap items-center gap-1.5 border-b border-line px-3 py-1.5 md:px-4">
      <label className="relative flex h-7 min-w-[160px] flex-1 items-center sm:max-w-[260px]">
        <Icon.Search size={13} className="pointer-events-none absolute left-2 text-fg-subtle" />
        <input
          ref={searchRef}
          type="search"
          value={filters.q}
          onChange={(e) => setFilters({ ...filters, q: e.target.value })}
          onKeyDown={(e) => {
            if (e.key === "Escape") {
              e.preventDefault();
              e.stopPropagation();
              if (filters.q) setFilters({ ...filters, q: "" });
              else (e.target as HTMLInputElement).blur();
            }
            if (e.key === "Enter" || e.key === "ArrowDown") (e.target as HTMLInputElement).blur();
          }}
          placeholder="Search issues"
          aria-label="Search issues"
          className="h-7 w-full rounded-md border border-line bg-transparent pl-7 pr-7 text-[12px] text-fg outline-none placeholder:text-fg-subtle focus:border-accent"
        />
        {!filters.q && <Kbd className="pointer-events-none absolute right-1.5">/</Kbd>}
      </label>

      {active.map((f) => (
        <span key={f} className="inline-flex h-7 items-center overflow-hidden rounded-md border border-line-strong text-[12px]">
          <span className="px-2 text-fg-subtle">{FIELD_NAMES[f]}</span>
          <button onClick={() => setField(f)} className="h-full border-l border-line px-2 text-fg hover:bg-hover">
            {describe(f)}
          </button>
          <button
            aria-label={`Remove ${FIELD_NAMES[f]} filter`}
            onClick={() => setFilters({ ...filters, [f]: [] } as Filters)}
            className="h-full border-l border-line px-1.5 text-fg-subtle hover:bg-hover hover:text-fg"
          >
            <Icon.Close size={12} />
          </button>
        </span>
      ))}

      <div className="relative">
        <button
          data-popover-trigger
          onClick={() => setMenuOpen((o) => !o)}
          aria-expanded={menuOpen}
          className="inline-flex h-7 items-center gap-1.5 rounded-md px-2 text-[12px] text-fg-muted hover:bg-hover hover:text-fg"
        >
          <Icon.Filter size={14} />
          Filter
        </button>
        <Popover open={menuOpen} onClose={() => setMenuOpen(false)} align="left" className="w-48">
          {fields.map((f) => (
            <button
              key={f}
              onClick={() => {
                setMenuOpen(false);
                setField(f);
              }}
              className="flex h-8 w-full items-center gap-2 rounded-md px-2 text-left text-[13px] text-fg-muted hover:bg-hover hover:text-fg"
            >
              {f === "status" && <StatusIcon status="in_progress" />}
              {f === "priority" && <PriorityIcon priority={2} />}
              {f === "assignee" && <Icon.User size={14} />}
              {f === "label" && <Icon.Tag size={14} />}
              {f === "project" && <Icon.Box size={14} />}
              {FIELD_NAMES[f]}
            </button>
          ))}
        </Popover>
      </div>

      {hasActiveFilters(filters) && (
        <button
          onClick={() => setFilters({ status: [], priority: [], assignee: [], label: [], project: [], q: "" })}
          className={cx("h-7 rounded-md px-2 text-[12px] text-fg-subtle hover:bg-hover hover:text-fg")}
        >
          Clear
        </button>
      )}

      {field && (
        <Picker title={`Filter by ${FIELD_NAMES[field].toLowerCase()}`} multi items={options(field)} onClose={() => setField(null)} onSelect={(id) => toggle(field, id)} />
      )}
    </div>
  );
}
