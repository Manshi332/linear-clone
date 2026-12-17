"use client";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { PROJECT_STATES } from "@/lib/constants";
import { projectProgress } from "@/lib/model";
import { useData } from "@/lib/store";
import { Avatar, Icon } from "../icons";
import { PageHeader } from "../IssuesView";
import { EmptyState } from "../ui";

function ProgressRing({ pct, color }: { pct: number; color: string }) {
  const r = 7;
  const c = 2 * Math.PI * r;
  return (
    <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden>
      <circle cx="9" cy="9" r={r} fill="none" stroke="var(--line-strong)" strokeWidth="2" />
      <circle cx="9" cy="9" r={r} fill="none" stroke={color} strokeWidth="2" strokeDasharray={`${(c * pct) / 100} ${c}`} transform="rotate(-90 9 9)" strokeLinecap="round" />
    </svg>
  );
}

export function ProjectsPage() {
  const ws = useData((s) => s.ws);
  const teamKey = useSearchParams().get("team");
  const team = ws.teams.find((t) => t.key === teamKey);
  const projects = ws.projects.filter((p) => !team || p.teamId === team.id);

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <PageHeader>
        <Icon.Box size={15} className="text-fg-muted" />
        <span className="font-medium text-fg">Projects</span>
        {team && <span className="text-fg-subtle">· {team.name}</span>}
        <span className="text-fg-subtle">{projects.length}</span>
      </PageHeader>

      {projects.length === 0 ? (
        <EmptyState icon={<Icon.Box size={22} />} title="No projects" body="This team has no projects yet." />
      ) : (
        <div className="min-h-0 flex-1 overflow-y-auto">
          <div className="hidden h-9 items-center gap-4 border-b border-line px-6 text-[12px] text-fg-subtle md:flex">
            <span className="flex-1">Name</span>
            <span className="w-28">Status</span>
            <span className="w-16">Lead</span>
            <span className="w-28">Target date</span>
            <span className="w-24 text-right">Progress</span>
          </div>
          {projects.map((p) => {
            const prog = projectProgress(ws, p.id);
            const lead = ws.users.find((u) => u.id === p.leadId);
            const teamOf = ws.teams.find((t) => t.id === p.teamId)!;
            const state = PROJECT_STATES[p.state];
            return (
              <Link
                key={p.id}
                href={`/team/${teamOf.key}?project=${p.id}`}
                className="flex flex-wrap items-center gap-x-4 gap-y-1.5 border-b border-line/60 px-4 py-3 text-[13px] hover:bg-hover md:h-12 md:flex-nowrap md:px-6 md:py-0"
              >
                <span className="flex min-w-0 flex-1 basis-full items-center gap-2.5 md:basis-auto">
                  <span className="flex h-6 w-6 items-center justify-center rounded-md" style={{ background: `${p.color}22`, color: p.color }}>
                    <Icon.Box size={14} />
                  </span>
                  <span className="truncate font-medium text-fg">{p.name}</span>
                  <span className="text-[12px] text-fg-subtle">{teamOf.key}</span>
                </span>
                <span className="flex w-28 items-center gap-1.5 text-[12px] text-fg-muted">
                  <span className="h-2 w-2 rounded-full" style={{ background: state.color }} />
                  {state.name}
                </span>
                <span className="w-16">
                  <Avatar user={lead} />
                </span>
                <span className="w-28 text-[12px] text-fg-muted">
                  {p.targetDate ? new Date(p.targetDate + "T00:00:00").toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" }) : "—"}
                </span>
                <span className="ml-auto flex w-24 items-center justify-end gap-2 text-[12px] text-fg-muted">
                  <ProgressRing pct={prog.pct} color={p.color} />
                  {prog.pct}%
                  <span className="text-fg-subtle">
                    ({prog.done}/{prog.total})
                  </span>
                </span>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
