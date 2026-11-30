import type { Metadata } from "next";
import { Suspense } from "react";
import { ResourceIndexClient } from "./resource-client";

export const metadata: Metadata = { title: "Web Studio" };

/** Legacy `cms.resource.index`: the schema's column fields, one row per record. 2026-11-30: loads in the browser from the API (resource-client.tsx). */
export default function Page() {
  return (
    <Suspense>
      <ResourceIndexClient />
    </Suspense>
  );
}
