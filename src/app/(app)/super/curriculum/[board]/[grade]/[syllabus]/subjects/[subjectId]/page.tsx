import type { Metadata } from "next";
import { Suspense } from "react";
import { SyllabusSubjectClient } from "./subject-client";

export const metadata: Metadata = { title: "Subject" };

/** 2026-11-30: loaded in the browser from the API (subject-client.tsx), not by the web server.  */
export default function Page() {
  return (
    <Suspense>
      <SyllabusSubjectClient />
    </Suspense>
  );
}
