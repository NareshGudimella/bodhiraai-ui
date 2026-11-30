import { Suspense } from "react";
import { DirectStudentClient } from "./direct-student-client";

/** 2026-11-30: loaded in the browser from the API (direct-student-client.tsx), not by the web server. */
export default function DirectStudentPage() {
  return (
    <Suspense>
      <DirectStudentClient />
    </Suspense>
  );
}
