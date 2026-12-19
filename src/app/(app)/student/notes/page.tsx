import type { Metadata } from "next";
import { Suspense } from "react";
import { PageHero } from "@/components/kit";
import { NotesViewer } from "@/components/notes/notes-viewer";

export const metadata: Metadata = { title: "Notes" };

/** not in legacy (2026-12-05): the published study notes of the student's class, grouped by subject. */
export default function NotesPage() {
  return (
    <div className="space-y-6">
      <PageHero icon="📒" eyebrow="Learn" title="Notes" subtitle="Study notes your teachers share with your class." />
      <Suspense>
        <NotesViewer path="/student/notes" />
      </Suspense>
    </div>
  );
}
