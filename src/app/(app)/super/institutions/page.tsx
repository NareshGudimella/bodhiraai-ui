import type { Metadata } from "next";
import { Suspense } from "react";
import { InstitutionsClient } from "./institutions-client";

export const metadata: Metadata = { title: "Institutions" };

/** 2026-11-30: loaded in the browser from the API (institutions-client.tsx), not by the web server. */
export default function Page() {
  return (
    <Suspense>
      <InstitutionsClient />
    </Suspense>
  );
}
