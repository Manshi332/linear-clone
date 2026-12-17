"use client";
import { useMemo } from "react";
import { useData } from "@/lib/store";
import { Icon } from "../icons";
import { IssuesView, type IssuesScope } from "../IssuesView";

export function MyIssuesPage() {
  const me = useData((s) => s.ws.currentUserId);
  const firstTeam = useData((s) => s.ws.teams[0].id);
  const scope = useMemo<IssuesScope>(
    () => ({
      key: "my-issues",
      title: "My issues",
      icon: <Icon.Target size={15} className="text-fg-muted" />,
      include: (i) => i.assigneeId === me,
      createDefaults: { teamId: firstTeam, assigneeId: me },
      hideFilters: ["assignee"],
    }),
    [me, firstTeam],
  );
  return <IssuesView scope={scope} />;
}
