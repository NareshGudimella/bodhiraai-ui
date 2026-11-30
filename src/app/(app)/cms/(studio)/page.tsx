import type { Metadata } from "next";
import { Suspense } from "react";
import { CmsDashboardClient } from "./dashboard-client";

export const metadata: Metadata = { title: "Web Studio" };

/** Legacy Cms\DashboardController. 2026-11-30: loads in the browser from the API (dashboard-client.tsx). */
export default function CmsDashboardPage() {
  return (
    <Suspense>
      <CmsDashboardClient />
    </Suspense>
  );
}
