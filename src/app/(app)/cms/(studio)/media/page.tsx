import type { Metadata } from "next";
import { Suspense } from "react";
import { CmsMediaClient } from "./media-client";

export const metadata: Metadata = { title: "Media" };

/** Legacy `cms.media.index`: folders, the upload form (a dialog, not in legacy), a 24-per-page grid. 2026-11-30: loads in the browser from the API (media-client.tsx). */
export default function Page() {
  return (
    <Suspense>
      <CmsMediaClient />
    </Suspense>
  );
}
