import type { Metadata } from "next";
import { Suspense } from "react";
import { IntegrationsClient } from "./integrations-client";

export const metadata: Metadata = { title: "Integrations" };

/** 2026-11-30: loaded in the browser from the API (integrations-client.tsx), not by the web server. */
export default function IntegrationsPage() {
  return (
    <Suspense>
      <IntegrationsClient />
    </Suspense>
  );
}
