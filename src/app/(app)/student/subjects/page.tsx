import type { Metadata } from "next";
import { Suspense } from "react";
import { SubjectsClient } from "./subjects-client";

export const metadata: Metadata = { title: "Subjects" };

/** 2026-11-30: loads in the browser from the API (subjects-client.tsx). */
export default function SubjectsPage() {
  return (
    <Suspense>
      <SubjectsClient />
    </Suspense>
  );
}
