import { Suspense } from "react";
import { MyIssuesPage } from "@/components/pages/MyIssuesPage";

export default function Page() {
  return (
    <Suspense>
      <MyIssuesPage />
    </Suspense>
  );
}
