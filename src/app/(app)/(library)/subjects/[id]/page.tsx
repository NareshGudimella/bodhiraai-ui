import type { Metadata } from "next";
import { Suspense } from "react";
import { SubjectClient } from "./subject-client";

export const metadata: Metadata = { title: "Subject" };

/** 2026-11-30: loaded in the browser (not in legacy), see subject-client.tsx. */
export default function ContentSubjectPage() {
  return (
    <Suspense>
      <SubjectClient />
    </Suspense>
  );
}
