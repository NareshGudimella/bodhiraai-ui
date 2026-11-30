import { Suspense } from "react";
import { ChildAssignmentsClient } from "./assignments-client";

/** 2026-11-30: loads in the browser from the API (assignments-client.tsx). */
export default function Page() {
  return (
    <Suspense>
      <ChildAssignmentsClient />
    </Suspense>
  );
}
