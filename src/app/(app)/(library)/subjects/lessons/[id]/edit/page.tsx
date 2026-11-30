import type { Metadata } from "next";
import { Suspense } from "react";
import { LessonClient } from "./lesson-client";

export const metadata: Metadata = { title: "Lesson" };

/** 2026-11-30: loaded in the browser (not in legacy), see lesson-client.tsx. */
export default function EditLessonPage() {
  return (
    <Suspense>
      <LessonClient />
    </Suspense>
  );
}
