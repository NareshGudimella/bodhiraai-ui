import type { Metadata } from "next";
import { Suspense } from "react";
import { QuizClient } from "./quiz-client";

export const metadata: Metadata = { title: "Test" };

/** 2026-11-30: loaded in the browser (not in legacy), see quiz-client.tsx. */
export default function QuizEditPage() {
  return (
    <Suspense>
      <QuizClient />
    </Suspense>
  );
}
