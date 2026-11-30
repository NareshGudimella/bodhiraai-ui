import type { Metadata } from "next";
import { Suspense } from "react";
import { QuizzesClient } from "./quizzes-client";

export const metadata: Metadata = { title: "Tests" };

/** 2026-11-30: loaded in the browser (not in legacy), see quizzes-client.tsx. */
export default function QuizzesPage() {
  return (
    <Suspense>
      <QuizzesClient />
    </Suspense>
  );
}
