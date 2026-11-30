import type { Metadata } from "next";
import { Suspense } from "react";
import { AttendanceClient } from "./attendance-client";

export const metadata: Metadata = { title: "Attendance" };

/** 2026-11-30: loads in the browser from the API (attendance-client.tsx). */
export default function AttendancePage() {
  return (
    <Suspense>
      <AttendanceClient />
    </Suspense>
  );
}
