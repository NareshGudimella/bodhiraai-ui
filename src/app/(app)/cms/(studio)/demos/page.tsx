import type { Metadata } from "next";
import { Suspense } from "react";
import { DemosClient } from "./demos-client";

export const metadata: Metadata = { title: "Demo Requests" };

/** Legacy `cms.leads.demos`: School / Student tabs, status filter, CSV export. 2026-11-30: loads in the browser from the API (demos-client.tsx). */
export default function Page() {
  return (
    <Suspense>
      <DemosClient />
    </Suspense>
  );
}
