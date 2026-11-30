import type { Metadata } from "next";
import { Suspense } from "react";
import { AnalyticsClient } from "./analytics-client";

export const metadata: Metadata = { title: "Analytics" };

/** 2026-11-30: loaded in the browser from the API (analytics-client.tsx), not by the web server. */
export default function AdminAnalyticsPage() {
  return (
    <Suspense>
      <AnalyticsClient />
    </Suspense>
  );
}
