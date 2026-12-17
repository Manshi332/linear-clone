import { Suspense } from "react";
import { TeamIssuesPage } from "@/components/pages/TeamIssuesPage";

export default function Page() {
  return (
    <Suspense>
      <TeamIssuesPage />
    </Suspense>
  );
}
