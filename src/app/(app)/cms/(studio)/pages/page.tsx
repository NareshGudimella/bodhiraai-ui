import type { Metadata } from "next";
import { Suspense } from "react";
import { CmsPagesClient } from "./pages-client";

export const metadata: Metadata = { title: "Pages" };

/** Legacy `cms.pages.index`. The status tabs filter on this page (not in legacy). 2026-11-30: loads in the browser from the API (pages-client.tsx). */
export default function Page() {
  return (
    <Suspense>
      <CmsPagesClient />
    </Suspense>
  );
}
