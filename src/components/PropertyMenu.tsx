"use client";
import { PRIORITIES, STATUSES } from "@/lib/constants";
import { actions, useData, useUI } from "@/lib/store";
import type { Priority, StatusId } from "@/lib/types";
import { Avatar, Icon, PriorityIcon, StatusIcon } from "./icons";
import { Picker, type PickerItem } from "./Picker";

/**
 * The one picker that S / P / A / L shortcuts, property chips and the command palette all open.
 * It edits either real issues (with undo) or the "create issue" draft.
 */
export function PropertyMenu() {
  const menu = useUI((s) => s.menu);
  const draft = useUI((s) => s.draft);
  const ws = useData((s) => s.ws);
  if (!menu) return null;

  const close = () => useUI.getState().set({ menu: null });
  const isDraft = menu.target.type === "draft";
  const ids = menu.target.type === "issues" ? menu.target.ids.filter((id) => ws.issues[id]) : [];
  const issues = ids.map((id) => ws.issues[id]);
  if (!isDraft && issues.length === 0) return null;

  /** value shared by all targets, or undefined if they differ */
  const common = <T,>(get: (i: { status: StatusId; priority: Priority; assigneeId: string | null; projectId: string | null }) => T) => {
    if (isDraft && draft) return get(draft as never);
    const vals = issues.map(get);
    return vals.every((v) => v === vals[0]) ? vals[0] : undefined;
  };

  const suffix = isDraft ? "" : issues.length > 1 ? ` (${issues.length} issues)` : "";
  const patchDraftOrIssues = (patch: Record<string, unknown>, label: string) => {
    if (isDraft) useUI.getState().updateDraft(patch);
    else actions.update(ids, patch, label);
  };

  if (menu.kind === "status") {
    const cur = common((i) => i.status);
    const items: PickerItem[] = STATUSES.map((s, n) => ({
      id: s.id,
      label: s.name,
      icon: <StatusIcon status={s.id} />,
      checked: cur === s.id,
      shortcut: String(n + 1),
    }));
    return (
      <Picker
        title={`Change status${suffix}`}
        items={items}
        onClose={close}
        onSelect={(id) => patchDraftOrIssues({ status: id as StatusId }, "Change status")}
      />
    );
  }

  if (menu.kind === "priority") {
    const cur = common((i) => i.priority);
    const order: Priority[] = [0, 1, 2, 3, 4];
    const items: PickerItem[] = order.map((p) => ({
      id: String(p),
      label: PRIORITIES[p].name,
      icon: <PriorityIcon priority={p} />,
      checked: cur === p,
      shortcut: PRIORITIES[p].key,
    }));
    return (
      <Picker
        title={`Set priority${suffix}`}
        items={items}
        onClose={close}
        onSelect={(id) => patchDraftOrIssues({ priority: Number(id) as Priority }, "Set priority")}
      />
    );
  }

  if (menu.kind === "assignee") {
    const cur = common((i) => i.assigneeId);
    const items: PickerItem[] = [
      { id: "none", label: "No assignee", icon: <Avatar user={null} />, checked: cur === null, shortcut: "0" },
      ...ws.users.map((u, n) => ({
        id: u.id,
        label: u.id === ws.currentUserId ? `${u.name} (you)` : u.name,
        icon: <Avatar user={u} />,
        checked: cur === u.id,
        shortcut: String(n + 1),
      })),
    ];
    return (
      <Picker
        title={`Assign to${suffix}`}
        items={items}
        onClose={close}
        onSelect={(id) => patchDraftOrIssues({ assigneeId: id === "none" ? null : id }, "Assign")}
      />
    );
  }

  if (menu.kind === "project") {
    const cur = common((i) => i.projectId);
    const items: PickerItem[] = [
      { id: "none", label: "No project", icon: <Icon.Box size={14} className="text-fg-subtle" />, checked: cur === null },
      ...ws.projects.map((p) => ({
        id: p.id,
        label: p.name,
        icon: <Icon.Box size={14} className="" />,
        checked: cur === p.id,
      })),
    ];
    return (
      <Picker
        title={`Move to project${suffix}`}
        items={items}
        onClose={close}
        onSelect={(id) => patchDraftOrIssues({ projectId: id === "none" ? null : id }, "Move to project")}
      />
    );
  }

  // labels (multi-select)
  const labelSets = isDraft ? [draft?.labelIds ?? []] : issues.map((i) => i.labelIds);
  const items: PickerItem[] = ws.labels.map((l) => ({
    id: l.id,
    label: l.name,
    icon: <span className="h-2.5 w-2.5 rounded-full" style={{ background: l.color }} />,
    checked: labelSets.length > 0 && labelSets.every((s) => s.includes(l.id)),
  }));
  return (
    <Picker
      title={`Labels${suffix}`}
      multi
      items={items}
      onClose={close}
      onSelect={(id) => {
        if (isDraft) {
          const cur = useUI.getState().draft?.labelIds ?? [];
          useUI.getState().updateDraft({ labelIds: cur.includes(id) ? cur.filter((x) => x !== id) : [...cur, id] });
        } else actions.toggleLabel(ids, id);
      }}
    />
  );
}
