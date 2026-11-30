import type { Metadata } from "next";
import { Suspense } from "react";
import { PlansClient } from "./plans-client";

export const metadata: Metadata = { title: "Plans" };

/** 2026-11-30: loaded in the browser from the API (plans-client.tsx), not by the web server. Hide/Activate and Delete stay Server Actions. */
export default function Page() {
  return (
    <Suspense>
      <PlansClient />
    </Suspense>
  );
}
