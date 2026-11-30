import { Suspense } from "react";
import { AttendanceClient } from "./attendance-client";

/** 2026-11-30: loaded in the browser from the API (attendance-client.tsx), not by the web server. */
export default function AttendancePage() {
  return (
    <Suspense>
      <AttendanceClient />
    </Suspense>
  );
}
