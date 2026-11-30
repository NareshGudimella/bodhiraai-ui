import { Suspense } from "react";
import { StudentAssignmentClient } from "./assignment-client";

/** 2026-11-30: loads in the browser from the API (assignment-client.tsx); the hand-in form is a Server Action. */
export default function StudentAssignmentPage() {
  return (
    <Suspense>
      <StudentAssignmentClient />
    </Suspense>
  );
}
