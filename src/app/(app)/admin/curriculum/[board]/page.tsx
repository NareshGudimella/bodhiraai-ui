import type { Metadata } from "next";
import { Suspense } from "react";
import { CurriculumView } from "../curriculum-view";

export const metadata: Metadata = { title: "Curriculum" };

/** not in legacy (2026-11-29): one board's syllabuses (/app/curriculum/cbse). 2026-11-30: loaded in the browser. */
export default function BoardPage() {
  return (
    <Suspense>
      <CurriculumView />
    </Suspense>
  );
}
