import type { Metadata } from "next";
import { Suspense } from "react";
import { SubscribersClient } from "./subscribers-client";

export const metadata: Metadata = { title: "Newsletter" };

/** Legacy `cms.leads.subscribers`. 2026-11-30: loads in the browser from the API (subscribers-client.tsx). */
export default function Page() {
  return (
    <Suspense>
      <SubscribersClient />
    </Suspense>
  );
}
