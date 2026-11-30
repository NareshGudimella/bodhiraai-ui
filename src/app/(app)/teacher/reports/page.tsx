import { Suspense } from "react";
import { ReportsClient } from "./reports-client";

/** 2026-11-30: loaded in the browser from the API (reports-client.tsx), not by the web server. */
export default function TeacherReports() {
  return (
    <Suspense>
      <ReportsClient />
    </Suspense>
  );
}
