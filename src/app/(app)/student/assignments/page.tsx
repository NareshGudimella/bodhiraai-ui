import type { Metadata } from "next";
import { Suspense } from "react";
import { StudentAssignmentsClient } from "./assignments-client";

export const metadata: Metadata = { title: "Assignments" };

/** 2026-11-30: loads in the browser from the API (assignments-client.tsx). */
export default function StudentAssignmentsPage() {
  return (
    <Suspense>
      <StudentAssignmentsClient />
    </Suspense>
  );
}
