import { Suspense } from "react";
import { LessonClient } from "./lesson-client";

/** 2026-11-30: loads in the browser from the API (lesson-client.tsx). */
export default function Page() {
  return (
    <Suspense>
      <LessonClient />
    </Suspense>
  );
}
