import type { Metadata } from "next";
import { Suspense } from "react";
import { EditCmsPageClient } from "./edit-page-client";

export const metadata: Metadata = { title: "Edit page" };

/** Legacy `cms.pages.edit`: settings plus the section builder. 2026-11-30: loads in the browser from the API (edit-page-client.tsx). */
export default function Page() {
  return (
    <Suspense>
      <EditCmsPageClient />
    </Suspense>
  );
}
