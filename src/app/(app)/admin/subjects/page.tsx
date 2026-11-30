import type { Metadata } from "next";
import { Suspense } from "react";
import { SubjectsClient } from "./subjects-client";

export const metadata: Metadata = { title: "Subjects" };

/** 2026-11-30: loaded in the browser from the API (subjects-client.tsx), not by the web server. */
export default function AdminSubjectsPage() {
  return (
    <Suspense>
      <SubjectsClient />
    </Suspense>
  );
}
