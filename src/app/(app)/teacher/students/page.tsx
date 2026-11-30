import { Suspense } from "react";
import { StudentsClient } from "./students-client";

/** 2026-11-30: loaded in the browser from the API (students-client.tsx), not by the web server. */
export default function StudentsPage() {
  return (
    <Suspense>
      <StudentsClient />
    </Suspense>
  );
}
