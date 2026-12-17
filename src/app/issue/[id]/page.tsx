import { Suspense } from "react";
import { IssuePage } from "@/components/pages/IssuePage";

export default function Page() {
  return (
    <Suspense>
      <IssuePage />
    </Suspense>
  );
}
