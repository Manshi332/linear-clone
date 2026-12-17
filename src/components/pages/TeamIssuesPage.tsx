"use client";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useMemo } from "react";
import { useData } from "@/lib/store";
import { IssuesView, PageHeader, type IssuesScope } from "../IssuesView";
import { EmptyState } from "../ui";
import { Icon } from "../icons";

export function TeamIssuesPage() {
  const { key } = useParams<{ key: string }>();
  const teams = useData((s) => s.ws.teams);
  const team = teams.find((t) => t.key.toLowerCase() === String(key).toLowerCase());

  const scope = useMemo<IssuesScope | null>(
    () =>
      team
        ? {
            key: `team-${team.key}`,
            title: team.name,
            icon: (
              <span className="flex h-4 w-4 items-center justify-center rounded text-[9px] font-bold text-white" style={{ background: team.color }}>
                {team.key[0]}
              </span>
            ),
            include: (i) => i.teamId === team.id,
            createDefaults: { teamId: team.id },
          }
        : null,
    [team],
  );

  if (!scope) {
    return (
      <>
        <PageHeader>Team not found</PageHeader>
        <EmptyState
          icon={<Icon.Layers size={22} />}
          title="Team not found"
          body={`There is no team with the key “${key}”.`}
          action={
            <Link href={`/team/${teams[0].key}`} className="rounded-md bg-accent px-3 py-1.5 text-[13px] font-medium text-white">
              Go to {teams[0].name}
            </Link>
          }
        />
      </>
    );
  }
  return <IssuesView key={scope.key} scope={scope} />;
}
