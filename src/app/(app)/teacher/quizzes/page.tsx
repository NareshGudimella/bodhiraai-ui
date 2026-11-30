import type { Metadata } from "next";
import { Suspense } from "react";
import { QuizzesClient } from "./quizzes-client";

export const metadata: Metadata = { title: "Tests" };

/** 2026-11-30: loaded in the browser from the API (quizzes-client.tsx), not by the web server. */
export default function TeacherQuizzesPage() {
  return (
    <Suspense>
      <QuizzesClient />
    </Suspense>
  );
}
