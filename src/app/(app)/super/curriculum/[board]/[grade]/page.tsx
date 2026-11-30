import type { Metadata } from "next";
import { Suspense } from "react";
import { CurriculumClassClient } from "./grade-client";

export const metadata: Metadata = { title: "Class" };

/** 2026-11-30: loaded in the browser from the API (grade-client.tsx), not by the web server.  */
export default function Page() {
  return (
    <Suspense>
      <CurriculumClassClient />
    </Suspense>
  );
}
