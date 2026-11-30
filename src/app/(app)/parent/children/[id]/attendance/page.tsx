import { Suspense } from "react";
import { ChildAttendanceClient } from "./attendance-client";

/** 2026-11-30: loads in the browser from the API (attendance-client.tsx). */
export default function Page() {
  return (
    <Suspense>
      <ChildAttendanceClient />
    </Suspense>
  );
}
