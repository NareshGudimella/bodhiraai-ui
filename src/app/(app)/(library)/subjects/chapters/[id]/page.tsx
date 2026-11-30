import type { Metadata } from "next";
import { Suspense } from "react";
import { ChapterClient } from "./chapter-client";

export const metadata: Metadata = { title: "Chapter" };

/** 2026-11-30: loaded in the browser (not in legacy), see chapter-client.tsx. */
export default function ContentChapterPage() {
  return (
    <Suspense>
      <ChapterClient />
    </Suspense>
  );
}
