import { Suspense } from "react";
import { AssignmentClient } from "./assignment-client";

/** 2026-11-30: loaded in the browser from the API (assignment-client.tsx), not by the web server. */
export default function AssignmentPage() {
  return (
    <Suspense>
      <AssignmentClient />
    </Suspense>
  );
}
