import type { Metadata } from "next";
import { Suspense } from "react";
import { CmsSettingsClient } from "./settings-client";

export const metadata: Metadata = { title: "Global Settings" };

/** Legacy `cms.settings`: one tab per settings group. 2026-11-30: loads in the browser from the API (settings-client.tsx). */
export default function Page() {
  return (
    <Suspense>
      <CmsSettingsClient />
    </Suspense>
  );
}
