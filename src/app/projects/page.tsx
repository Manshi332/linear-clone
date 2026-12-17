import { Suspense } from "react";
import { ProjectsPage } from "@/components/pages/ProjectsPage";

export default function Page() {
  return (
    <Suspense>
      <ProjectsPage />
    </Suspense>
  );
}
