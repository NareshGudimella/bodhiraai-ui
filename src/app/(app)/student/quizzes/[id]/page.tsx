import { Suspense } from "react";
import { QuizClient } from "./quiz-client";

/** 2026-11-30: loads in the browser from the API (quiz-client.tsx); the attempt itself is Server Actions. */
export default function Page() {
  return (
    <Suspense>
      <QuizClient />
    </Suspense>
  );
}
