import type { Metadata } from "next";
import { Suspense } from "react";
import { NotesManager } from "@/components/notes/notes-manager";

export const metadata: Metadata = { title: "Notes" };

/** not in legacy (2026-12-05): study notes, loaded and saved in the browser (components/notes/). */
export default function NotesPage() {
  return (
    <Suspense>
      <NotesManager scope="teacher" />
    </Suspense>
  );
}
