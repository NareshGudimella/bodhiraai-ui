import type { Metadata } from "next";
import { Suspense } from "react";
import { LibraryClient } from "./library-client";

export const metadata: Metadata = { title: "Subjects" };

/** 2026-11-30: loaded in the browser (not in legacy), see library-client.tsx. */
export default function ContentLibraryPage() {
  return (
    <Suspense>
      <LibraryClient />
    </Suspense>
  );
}
