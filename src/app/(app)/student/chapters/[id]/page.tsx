import { Suspense } from "react";
import { ChapterClient } from "./chapter-client";

/** 2026-11-30: loads in the browser from the API (chapter-client.tsx). */
export default function ChapterPage() {
  return (
    <Suspense>
      <ChapterClient />
    </Suspense>
  );
}
