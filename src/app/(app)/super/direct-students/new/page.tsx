import type { Metadata } from "next";
import { Suspense } from "react";
import { NewDirectStudentClient } from "./new-student-client";

export const metadata: Metadata = { title: "Add student" };

/** 2026-11-30: loaded in the browser from the API (new-student-client.tsx), not by the web server. */
export default function Page() {
  return (
    <Suspense>
      <NewDirectStudentClient />
    </Suspense>
  );
}
