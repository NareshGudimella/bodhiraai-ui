import type { Metadata } from "next";
import { Suspense } from "react";
import { QuizzesClient } from "./quizzes-client";

export const metadata: Metadata = { title: "Tests" };

/** 2026-11-30: loads in the browser from the API (quizzes-client.tsx). */
export default function Page() {
  return (
    <Suspense>
      <QuizzesClient />
    </Suspense>
  );
}
