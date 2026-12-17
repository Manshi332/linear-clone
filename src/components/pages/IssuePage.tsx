"use client";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { useHotkeys } from "@/hooks/useHotkeys";
import { PRIORITY_BY_ID, STATUS_BY_ID } from "@/lib/constants";
import { addComment, deleteComment, DESCRIPTION_MAX, findByIdentifier, identifier, subIssues, timeAgo, TITLE_MAX } from "@/lib/model";
import { actions, toast, useData, useUI, type MenuKind } from "@/lib/store";
import type { Issue, Workspace } from "@/lib/types";
import { Avatar, Icon, PriorityIcon, StatusIcon } from "../icons";
import { DueBadge, LabelPill } from "../IssueList";
import { PageHeader } from "../IssuesView";
import { Button, EmptyState, Kbd, ModKey, cx } from "../ui";

function useAutosize(ref: React.RefObject<HTMLTextAreaElement | null>, value: string) {
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.style.height = "0px";
    el.style.height = `${el.scrollHeight}px`;
  }, [ref, value]);
}

/** Title that edits in place: Enter saves, Escape cancels, empty titles are rejected. */
function TitleEditor({ issue }: { issue: Issue }) {
  const [value, setValue] = useState(issue.title);
  const [error, setError] = useState<string | null>(null);
  const ref = useRef<HTMLTextAreaElement>(null);
  useEffect(() => setValue(issue.title), [issue.id, issue.title]);
  useAutosize(ref, value);
  useEffect(() => {
    const focus = () => ref.current?.focus();
    window.addEventListener("lc:edit-title", focus);
    return () => window.removeEventListener("lc:edit-title", focus);
  }, []);

  const save = () => {
    if (value.trim() === issue.title) return setError(null);
    if (!value.trim()) {
      setError("Title can't be empty");
      setValue(issue.title);
      return;
    }
    setError(null);
    actions.update([issue.id], { title: value }, "Rename issue");
  };

  return (
    <div>
      <textarea
        ref={ref}
        value={value}
        rows={1}
        maxLength={TITLE_MAX}
        aria-label="Issue title"
        onChange={(e) => setValue(e.target.value.replace(/\n/g, ""))}
        onBlur={save}
        onKeyDown={(e) => {
          if (e.key === "Enter") {
            e.preventDefault();
            e.currentTarget.blur();
          } else if (e.key === "Escape") {
            e.preventDefault();
            e.stopPropagation();
            setValue(issue.title);
            setError(null);
            requestAnimationFrame(() => ref.current?.blur());
          }
        }}
        className="w-full resize-none overflow-hidden bg-transparent text-[22px] font-semibold leading-tight text-fg outline-none placeholder:text-fg-subtle"
      />
      {error && (
        <p role="alert" className="text-[12px] text-danger">
          {error}
        </p>
      )}
    </div>
  );
}

function DescriptionEditor({ issue }: { issue: Issue }) {
  const [value, setValue] = useState(issue.description);
  const [focused, setFocused] = useState(false);
  const ref = useRef<HTMLTextAreaElement>(null);
  useEffect(() => {
    if (!focused) setValue(issue.description);
  }, [issue.id, issue.description, focused]);
  useAutosize(ref, value);

  const save = () => {
    setFocused(false);
    if (value !== issue.description) actions.update([issue.id], { description: value }, "Edit description");
  };

  return (
    <div className="relative">
      <textarea
        ref={ref}
        value={value}
        maxLength={DESCRIPTION_MAX}
        aria-label="Description"
        placeholder="Add description…"
        onFocus={() => setFocused(true)}
        onChange={(e) => setValue(e.target.value)}
        onBlur={save}
        onKeyDown={(e) => {
          if (e.key === "Escape") {
            e.preventDefault();
            e.stopPropagation();
            e.currentTarget.blur();
          }
        }}
        className="min-h-[80px] w-full resize-none overflow-hidden bg-transparent text-[14px] leading-relaxed text-fg-muted outline-none placeholder:text-fg-subtle"
      />
      {focused && value.length > DESCRIPTION_MAX * 0.9 && (
        <span className="absolute bottom-0 right-0 text-[11px] text-warning">
          {value.length}/{DESCRIPTION_MAX}
        </span>
      )}
    </div>
  );
}

function PropertyRow({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex min-h-8 items-center gap-2">
      <span className="w-20 shrink-0 text-[12px] text-fg-subtle">{label}</span>
      <div className="min-w-0 flex-1">{children}</div>
    </div>
  );
}

function PropButton({ onClick, children, label, kbd }: { onClick: () => void; children: React.ReactNode; label: string; kbd?: string }) {
  return (
    <button
      onClick={onClick}
      aria-label={label}
      title={kbd ? `${label}  ${kbd}` : label}
      className="flex h-7 w-full items-center gap-2 rounded-md px-1.5 text-left text-[13px] text-fg hover:bg-hover"
    >
      {children}
    </button>
  );
}

function Properties({ issue, ws }: { issue: Issue; ws: Workspace }) {
  const open = (kind: MenuKind) => () => useUI.getState().openMenu(kind, { type: "issues", ids: [issue.id] });
  const assignee = ws.users.find((u) => u.id === issue.assigneeId);
  const project = ws.projects.find((p) => p.id === issue.projectId);
  const labels = ws.labels.filter((l) => issue.labelIds.includes(l.id));
  const closed = STATUS_BY_ID[issue.status].closed;

  return (
    <div className="space-y-0.5">
      <PropertyRow label="Status">
        <PropButton onClick={open("status")} label="Change status" kbd="S">
          <StatusIcon status={issue.status} />
          {STATUS_BY_ID[issue.status].name}
        </PropButton>
      </PropertyRow>
      <PropertyRow label="Priority">
        <PropButton onClick={open("priority")} label="Set priority" kbd="P">
          <PriorityIcon priority={issue.priority} />
          {PRIORITY_BY_ID[issue.priority].name}
        </PropButton>
      </PropertyRow>
      <PropertyRow label="Assignee">
        <PropButton onClick={open("assignee")} label="Assign" kbd="A">
          <Avatar user={assignee} />
          <span className={cx(!assignee && "text-fg-muted")}>{assignee?.name ?? "Unassigned"}</span>
        </PropButton>
      </PropertyRow>
      <PropertyRow label="Labels">
        <button onClick={open("labels")} aria-label="Change labels" title="Labels  L" className="flex min-h-7 w-full flex-wrap items-center gap-1 rounded-md px-1.5 py-1 text-left hover:bg-hover">
          {labels.length ? labels.map((l) => <LabelPill key={l.id} name={l.name} color={l.color} />) : <span className="text-[13px] text-fg-muted">Add label</span>}
        </button>
      </PropertyRow>
      <PropertyRow label="Project">
        <PropButton onClick={open("project")} label="Move to project" kbd="⇧P">
          <Icon.Box size={14} className="text-fg-subtle" />
          <span className={cx("truncate", !project && "text-fg-muted")}>{project?.name ?? "No project"}</span>
        </PropButton>
      </PropertyRow>
      <PropertyRow label="Due date">
        <div className="flex items-center gap-1">
          <label className="relative flex h-7 flex-1 cursor-pointer items-center gap-2 rounded-md px-1.5 text-[13px] hover:bg-hover">
            {issue.dueDate ? <DueBadge due={issue.dueDate} closed={closed} /> : <span className="flex items-center gap-2 text-fg-muted"><Icon.Calendar size={14} /> Set due date</span>}
            <input
              type="date"
              aria-label="Due date"
              value={issue.dueDate ?? ""}
              onChange={(e) => actions.update([issue.id], { dueDate: e.target.value || null }, "Set due date")}
              className="absolute inset-0 cursor-pointer opacity-0"
            />
          </label>
          {issue.dueDate && (
            <button aria-label="Clear due date" onClick={() => actions.update([issue.id], { dueDate: null }, "Clear due date")} className="rounded p-1 text-fg-subtle hover:bg-hover hover:text-fg">
              <Icon.Close size={12} />
            </button>
          )}
        </div>
      </PropertyRow>
      <div className="space-y-1 pt-3 text-[12px] text-fg-subtle">
        <p>Created {timeAgo(issue.createdAt)} by {ws.users.find((u) => u.id === issue.creatorId)?.name ?? "someone"}</p>
        <p>Updated {timeAgo(issue.updatedAt)}</p>
      </div>
    </div>
  );
}

function SubIssues({ issue, ws }: { issue: Issue; ws: Workspace }) {
  const subs = subIssues(ws, issue.id);
  const done = subs.filter((s) => s.status === "done").length;
  return (
    <section className="mt-6" aria-label="Sub-issues">
      <div className="mb-1 flex items-center gap-2 text-[13px]">
        <span className="font-medium text-fg">Sub-issues</span>
        {subs.length > 0 && (
          <span className="text-[12px] text-fg-subtle">
            {done}/{subs.length}
          </span>
        )}
        <Button size="xs" className="ml-auto" onClick={() => useUI.getState().openCreate({ teamId: issue.teamId, parentId: issue.id, projectId: issue.projectId })}>
          <Icon.Plus size={12} /> Add sub-issue
        </Button>
      </div>
      {subs.length > 0 && (
        <>
          <div className="mb-2 h-1 overflow-hidden rounded-full bg-line">
            <div className="h-full rounded-full bg-accent transition-[width]" style={{ width: `${(done / subs.length) * 100}%` }} />
          </div>
          <ul className="overflow-hidden rounded-lg border border-line">
            {subs.map((s) => (
              <li key={s.id} className="border-b border-line last:border-0">
                <Link href={`/issue/${identifier(ws, s)}`} className="flex h-9 items-center gap-2.5 px-3 text-[13px] hover:bg-hover">
                  <PriorityIcon priority={s.priority} />
                  <span className="w-14 text-[12px] text-fg-subtle">{identifier(ws, s)}</span>
                  <StatusIcon status={s.status} />
                  <span className={cx("flex-1 truncate", STATUS_BY_ID[s.status].closed ? "text-fg-muted" : "text-fg")}>{s.title}</span>
                  <Avatar user={ws.users.find((u) => u.id === s.assigneeId)} />
                </Link>
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  );
}

function ActivityFeed({ issue, ws }: { issue: Issue; ws: Workspace }) {
  const [body, setBody] = useState("");
  const [error, setError] = useState<string | null>(null);
  const ref = useRef<HTMLTextAreaElement>(null);
  useAutosize(ref, body);

  useEffect(() => {
    const focus = () => ref.current?.focus();
    window.addEventListener("lc:comment", focus);
    return () => window.removeEventListener("lc:comment", focus);
  }, []);

  const items = [
    ...ws.activity.filter((a) => a.issueId === issue.id).map((a) => ({ kind: "activity" as const, at: a.createdAt, a })),
    ...ws.comments.filter((c) => c.issueId === issue.id).map((c) => ({ kind: "comment" as const, at: c.createdAt, c })),
  ].sort((x, y) => x.at - y.at);

  const submit = () => {
    if (!body.trim()) {
      setError("Write something before sending");
      return;
    }
    const ok = useData.getState().commit("Comment", (cur) => addComment(cur, issue.id, body));
    if (ok) {
      setBody("");
      setError(null);
    }
  };

  return (
    <section className="mt-8 border-t border-line pt-5" aria-label="Activity">
      <h2 className="mb-3 text-[13px] font-medium text-fg">Activity</h2>
      <ol className="space-y-3">
        {items.length === 0 && <li className="text-[12px] text-fg-subtle">No activity yet.</li>}
        {items.map((it) => {
          if (it.kind === "activity") {
            const actor = ws.users.find((u) => u.id === it.a.actorId);
            return (
              <li key={it.a.id} className="flex items-center gap-2 pl-1 text-[12px] text-fg-subtle">
                <Avatar user={actor} size={16} />
                <span>
                  <span className="text-fg-muted">{actor?.name}</span> {it.a.text}
                </span>
                <span>· {timeAgo(it.a.createdAt)}</span>
              </li>
            );
          }
          const author = ws.users.find((u) => u.id === it.c.authorId);
          const mine = it.c.authorId === ws.currentUserId;
          return (
            <li key={it.c.id} className="group rounded-lg border border-line bg-surface-2/50 p-3">
              <div className="mb-1.5 flex items-center gap-2 text-[12px]">
                <Avatar user={author} size={18} />
                <span className="font-medium text-fg">{author?.name}</span>
                <span className="text-fg-subtle">{timeAgo(it.c.createdAt)}</span>
                {mine && (
                  <button
                    aria-label="Delete comment"
                    onClick={() => {
                      if (useData.getState().commit("Delete comment", (cur) => deleteComment(cur, it.c.id))) toast("Comment deleted", { undo: true });
                    }}
                    className="ml-auto rounded p-1 text-fg-subtle opacity-0 hover:bg-hover hover:text-danger focus:opacity-100 group-hover:opacity-100"
                  >
                    <Icon.Trash size={12} />
                  </button>
                )}
              </div>
              <p className="whitespace-pre-wrap break-words text-[13px] text-fg-muted">{it.c.body}</p>
            </li>
          );
        })}
      </ol>

      <div className="mt-4 rounded-lg border border-line-strong bg-surface p-2 focus-within:border-accent">
        <textarea
          ref={ref}
          value={body}
          onChange={(e) => {
            setBody(e.target.value);
            if (error) setError(null);
          }}
          onKeyDown={(e) => {
            if ((e.metaKey || e.ctrlKey) && e.key === "Enter") {
              e.preventDefault();
              submit();
            } else if (e.key === "Escape") {
              e.preventDefault();
              e.stopPropagation();
              e.currentTarget.blur();
            }
          }}
          rows={2}
          placeholder="Leave a comment…"
          aria-label="Comment"
          aria-invalid={!!error}
          className="w-full resize-none overflow-hidden bg-transparent px-1 text-[13px] text-fg outline-none placeholder:text-fg-subtle"
        />
        <div className="flex items-center gap-2">
          {error ? (
            <span role="alert" className="text-[12px] text-danger">
              {error}
            </span>
          ) : (
            <span className="hidden items-center gap-1 text-[11px] text-fg-subtle sm:flex">
              <ModKey /> <Kbd>↵</Kbd> to send · <Kbd>M</Kbd> to focus
            </span>
          )}
          <Button variant="primary" size="xs" className="ml-auto" onClick={submit}>
            Comment
          </Button>
        </div>
      </div>
    </section>
  );
}

export function IssuePage() {
  const router = useRouter();
  const { id: ident } = useParams<{ id: string }>();
  const ws = useData((s) => s.ws);
  const visibleIds = useUI((s) => s.visibleIds);
  const lastListUrl = useUI((s) => s.lastListUrl);
  const blocked = useUI((s) => s.paletteOpen || s.createOpen || !!s.menu || s.helpOpen);
  const issue = findByIdentifier(ws, decodeURIComponent(String(ident)));

  useEffect(() => {
    useUI.getState().set({ pageIssueId: issue?.id ?? null, focusedId: null, selectedIds: [] });
    return () => useUI.getState().set({ pageIssueId: null });
  }, [issue?.id]);

  const pos = issue ? visibleIds.indexOf(issue.id) : -1;
  const go = (dir: 1 | -1) => {
    if (pos === -1) return;
    const nextId = visibleIds[pos + dir];
    const next = nextId ? ws.issues[nextId] : undefined;
    if (next) router.push(`/issue/${identifier(ws, next)}`);
  };

  useHotkeys(
    {
      j: () => go(1),
      k: () => go(-1),
      e: () => window.dispatchEvent(new Event("lc:edit-title")),
      Escape: () => router.push(lastListUrl),
    },
    !blocked,
  );

  if (!issue) {
    return (
      <>
        <PageHeader>
          <span className="text-fg-muted">Issue not found</span>
        </PageHeader>
        <EmptyState
          icon={<Icon.Search size={22} />}
          title={`${ident} doesn't exist`}
          body="It may have been deleted, or the link is wrong. If you just deleted it, you can still undo."
          action={
            <div className="flex gap-2">
              <Button variant="outline" size="md" onClick={actions.undo}>
                <Icon.Undo size={14} /> Undo
              </Button>
              <Button variant="primary" size="md" onClick={() => router.push(lastListUrl)}>
                Back to issues
              </Button>
            </div>
          }
        />
      </>
    );
  }

  const team = ws.teams.find((t) => t.id === issue.teamId)!;
  const parent = issue.parentId ? ws.issues[issue.parentId] : null;
  const label = identifier(ws, issue);

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <PageHeader
        right={
          <div className="flex items-center gap-1">
            {pos !== -1 && (
              <span className="mr-1 hidden items-center gap-1 text-[12px] text-fg-subtle sm:flex">
                {pos + 1} / {visibleIds.length}
                <button aria-label="Previous issue (K)" title="Previous  K" disabled={pos <= 0} onClick={() => go(-1)} className="rounded p-1 hover:bg-hover hover:text-fg disabled:opacity-40">
                  <Icon.ChevronDown size={14} className="rotate-180" />
                </button>
                <button aria-label="Next issue (J)" title="Next  J" disabled={pos >= visibleIds.length - 1} onClick={() => go(1)} className="rounded p-1 hover:bg-hover hover:text-fg disabled:opacity-40">
                  <Icon.ChevronDown size={14} />
                </button>
              </span>
            )}
            <Button
              aria-label="Copy link"
              title="Copy link"
              onClick={() =>
                navigator.clipboard?.writeText(window.location.href).then(
                  () => toast("Link copied", { tone: "success" }),
                  () => toast("Couldn't copy the link", { tone: "error" }),
                )
              }
            >
              <Icon.Link size={14} />
            </Button>
            <Button
              aria-label="Delete issue"
              title="Delete  ⌘⌫"
              variant="danger"
              onClick={() => {
                actions.remove([issue.id]);
                router.push(lastListUrl);
              }}
            >
              <Icon.Trash size={14} />
            </Button>
          </div>
        }
      >
        <Link href={`/team/${team.key}`} className="truncate text-fg-muted hover:text-fg">
          {team.name}
        </Link>
        <Icon.Chevron size={12} className="shrink-0 text-fg-subtle" />
        {parent && (
          <>
            <Link href={`/issue/${identifier(ws, parent)}`} className="hidden truncate text-fg-muted hover:text-fg sm:inline">
              {identifier(ws, parent)}
            </Link>
            <Icon.Chevron size={12} className="hidden shrink-0 text-fg-subtle sm:inline" />
          </>
        )}
        <span className="text-fg">{label}</span>
      </PageHeader>

      <div className="flex min-h-0 flex-1 flex-col overflow-y-auto lg:flex-row lg:overflow-hidden">
        <article className="min-w-0 flex-1 px-4 py-6 md:px-10 lg:overflow-y-auto lg:py-8">
          <div className="mx-auto max-w-[760px]">
            {parent && (
              <Link href={`/issue/${identifier(ws, parent)}`} className="mb-3 inline-flex items-center gap-1.5 rounded-md border border-line px-2 py-0.5 text-[12px] text-fg-muted hover:bg-hover">
                <span className="text-fg-subtle">Sub-issue of</span>
                <StatusIcon status={parent.status} size={12} />
                {parent.title}
              </Link>
            )}
            <TitleEditor key={issue.id} issue={issue} />
            <div className="mt-3">
              <DescriptionEditor key={issue.id} issue={issue} />
            </div>
            <SubIssues issue={issue} ws={ws} />
            <ActivityFeed key={issue.id} issue={issue} ws={ws} />
          </div>
        </article>
        <aside aria-label="Issue properties" className="order-first shrink-0 border-b border-line px-4 py-3 lg:order-none lg:w-[300px] lg:overflow-y-auto lg:border-b-0 lg:border-l lg:px-5 lg:py-6">
          <Properties issue={issue} ws={ws} />
        </aside>
      </div>
    </div>
  );
}
