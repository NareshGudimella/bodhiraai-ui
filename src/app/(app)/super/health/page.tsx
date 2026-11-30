import type { Metadata } from "next";
import { Suspense } from "react";
import { SuperHealthClient } from "./health-client";

export const metadata: Metadata = { title: "Health" };

/** 2026-11-30: loaded in the browser from the API (health-client.tsx), not by the web server. */
export default function Page() {
  return (
    <Suspense>
      <SuperHealthClient />
    </Suspense>
  );
}
