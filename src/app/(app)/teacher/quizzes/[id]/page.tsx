import { Suspense } from "react";
import { QuizAnalyticsClient } from "./quiz-client";

/** 2026-11-30: loaded in the browser from the API (quiz-client.tsx), not by the web server. */
export default function QuizAnalyticsPage() {
  return (
    <Suspense>
      <QuizAnalyticsClient />
    </Suspense>
  );
}
