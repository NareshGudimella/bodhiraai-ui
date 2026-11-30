import type { Metadata } from "next";
import { Suspense } from "react";
import { SyllabusClient } from "./syllabus-client";

export const metadata: Metadata = { title: "Syllabus" };

/** 2026-11-30: loaded in the browser from the API (syllabus-client.tsx), not by the web server.  */
export default function Page() {
  return (
    <Suspense>
      <SyllabusClient />
    </Suspense>
  );
}
