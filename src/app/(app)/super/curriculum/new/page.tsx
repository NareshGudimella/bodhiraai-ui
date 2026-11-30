import type { Metadata } from "next";
import { Suspense } from "react";
import { NewSyllabusClient } from "./new-syllabus-client";

export const metadata: Metadata = { title: "New syllabus" };

/** 2026-11-30: loaded in the browser from the API (new-syllabus-client.tsx), not by the web server.  */
export default function Page() {
  return (
    <Suspense>
      <NewSyllabusClient />
    </Suspense>
  );
}
