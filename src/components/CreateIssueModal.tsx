"use client";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { PRIORITY_BY_ID, STATUS_BY_ID } from "@/lib/constants";
import { createIssue, identifier, TITLE_MAX, validateTitle } from "@/lib/model";
import { toast, useData, useUI } from "@/lib/store";
import { Avatar, Icon, PriorityIcon, StatusIcon } from "./icons";
import { isTypingTarget } from "@/hooks/useHotkeys";
import { Button, Chip, Kbd, ModKey, Modal, cx } from "./ui";

export function CreateIssueModal() {
  const open = useUI((s) => s.createOpen);
  const draft = useUI((s) => s.draft);
  if (!open || !draft) return null;
  return <CreateIssueForm />;
}

function CreateIssueForm() {
  const router = useRouter();
  const draft = useUI((s) => s.draft)!;
  const ws = useData((s) => s.ws);
  const { updateDraft, closeCreate, openMenu } = useUI.getState();
  const [error, setError] = useState<string | null>(null);
  const titleRef = useRef<HTMLInputElement>(null);

  const team = ws.teams.find((t) => t.id === draft.teamId) ?? ws.teams[0];
  const assignee = ws.users.find((u) => u.id === draft.assigneeId);
  const project = ws.projects.find((p) => p.id === draft.projectId);
  const parent = draft.parentId ? ws.issues[draft.parentId] : null;
  const labels = ws.labels.filter((l) => draft.labelIds?.includes(l.id));

  const submit = () => {
    const err = validateTitle(draft.title);
    if (err) {
      setError(err);
      titleRef.current?.focus();
      return;
    }
    let createdIdent = "";
    const ok = useData.getState().commit("Create issue", (cur) => {
      const { ws: next, issue } = createIssue(cur, draft);
      createdIdent = identifier(next, issue);
      return next;
    });
    if (!ok) return;
    toast(`Created ${createdIdent}`, { tone: "success", undo: true });
    if (draft.createMore) {
      updateDraft({ title: "", description: "" });
      setError(null);
      titleRef.current?.focus();
    } else {
      closeCreate(false);
      if (parent) router.push(`/issue/${createdIdent}`);
    }
  };

  const onKeyDown = (e: React.KeyboardEvent) => {
    if ((e.metaKey || e.ctrlKey) && e.key === "Enter") {
      e.preventDefault();
      submit();
      return;
    }
    // S / P / A / L open pickers when focus is on a chip (not while typing)
    if (!isTypingTarget(e.target) && !e.metaKey && !e.ctrlKey) {
      const kind = ({ s: "status", p: "priority", a: "assignee", l: "labels" } as const)[e.key.toLowerCase() as "s"];
      if (kind) {
        e.preventDefault();
        openMenu(kind, { type: "draft" });
      }
    }
  };

  return (
    <Modal onClose={() => closeCreate(true)} className="max-w-[680px]" labelledBy="create-title">
      <div onKeyDown={onKeyDown}>
        <div className="flex items-center gap-2 px-4 pt-3.5 text-[12px] text-fg-muted">
          <select
            aria-label="Team"
            value={draft.teamId}
            onChange={(e) => updateDraft({ teamId: e.target.value, projectId: null })}
            className="h-6 rounded-md border border-line-strong bg-surface-2 px-1.5 text-[12px] text-fg outline-none"
          >
            {ws.teams.map((t) => (
              <option key={t.id} value={t.id}>
                {t.key}
              </option>
            ))}
          </select>
          <Icon.Chevron size={12} className="text-fg-subtle" />
          <span id="create-title" className="text-fg">
            {parent ? `New sub-issue of ${identifier(ws, parent)}` : "New issue"}
          </span>
          <button
            type="button"
            aria-label="Close"
            onClick={() => closeCreate(true)}
            className="ml-auto rounded p-1 text-fg-subtle hover:bg-hover hover:text-fg"
          >
            <Icon.Close size={14} />
          </button>
        </div>

        <div className="px-4 pt-3">
          <input
            ref={titleRef}
            data-autofocus
            value={draft.title}
            maxLength={TITLE_MAX + 20}
            onChange={(e) => {
              updateDraft({ title: e.target.value });
              if (error) setError(null);
            }}
            placeholder="Issue title"
            aria-label="Issue title"
            aria-invalid={!!error}
            aria-describedby={error ? "title-error" : undefined}
            className="w-full bg-transparent text-[18px] font-medium text-fg outline-none placeholder:text-fg-subtle"
          />
          {error && (
            <p id="title-error" role="alert" className="mt-1 text-[12px] text-danger">
              {error}
            </p>
          )}
          <textarea
            value={draft.description}
            onChange={(e) => updateDraft({ description: e.target.value })}
            placeholder="Add description…"
            aria-label="Description"
            rows={4}
            className="mt-2 w-full resize-none bg-transparent text-[14px] leading-relaxed text-fg-muted outline-none placeholder:text-fg-subtle"
          />
        </div>

        <div className="flex flex-wrap gap-1.5 px-4 pb-3">
          <Chip onClick={() => openMenu("status", { type: "draft" })} title="Status (S)">
            <StatusIcon status={draft.status ?? "todo"} />
            {STATUS_BY_ID[draft.status ?? "todo"].name}
          </Chip>
          <Chip onClick={() => openMenu("priority", { type: "draft" })} title="Priority (P)">
            <PriorityIcon priority={draft.priority ?? 0} />
            {draft.priority ? PRIORITY_BY_ID[draft.priority].name : "Priority"}
          </Chip>
          <Chip onClick={() => openMenu("assignee", { type: "draft" })} title="Assignee (A)">
            <Avatar user={assignee} size={16} />
            {assignee?.name ?? "Assignee"}
          </Chip>
          <Chip onClick={() => openMenu("labels", { type: "draft" })} title="Labels (L)">
            {labels.length ? (
              <>
                <span className="flex -space-x-0.5">
                  {labels.map((l) => (
                    <span key={l.id} className="h-2 w-2 rounded-full ring-1 ring-surface" style={{ background: l.color }} />
                  ))}
                </span>
                {labels.length === 1 ? labels[0].name : `${labels.length} labels`}
              </>
            ) : (
              <>
                <Icon.Tag size={14} />
                Labels
              </>
            )}
          </Chip>
          <Chip onClick={() => openMenu("project", { type: "draft" })} title="Project">
            <Icon.Box size={14} />
            {project?.name ?? "Project"}
          </Chip>
          <label className={cx("relative inline-flex h-7 items-center gap-1.5 rounded-md border border-line-strong px-2 text-[12px] text-fg-muted hover:bg-hover")}>
            <Icon.Calendar size={14} />
            <span>{draft.dueDate ?? "Due date"}</span>
            <input
              type="date"
              aria-label="Due date"
              value={draft.dueDate ?? ""}
              onChange={(e) => updateDraft({ dueDate: e.target.value || null })}
              className="absolute inset-0 cursor-pointer opacity-0"
            />
          </label>
        </div>

        <div className="flex items-center gap-3 border-t border-line px-4 py-2.5">
          <span className="hidden text-[12px] text-fg-subtle sm:inline">
            Team <span className="text-fg-muted">{team.name}</span>
          </span>
          <label className="ml-auto flex cursor-pointer items-center gap-2 text-[12px] text-fg-muted">
            <input type="checkbox" checked={draft.createMore} onChange={(e) => updateDraft({ createMore: e.target.checked })} className="accent-[var(--accent)]" />
            Create more
          </label>
          <Button variant="primary" size="md" onClick={submit}>
            Create issue
            <span className="hidden items-center gap-0.5 opacity-80 sm:inline-flex">
              <ModKey className="border-white/20 bg-white/10 text-white" />
              <Kbd className="border-white/20 bg-white/10 text-white">↵</Kbd>
            </span>
          </Button>
        </div>
      </div>
    </Modal>
  );
}
