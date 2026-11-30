import type { Metadata } from "next";
import { Suspense } from "react";
import { ProgressClient } from "./progress-client";

export const metadata: Metadata = { title: "My progress" };

/** 2026-11-30: loads in the browser from the API (progress-client.tsx). */
export default function Page() {
  return (
    <Suspense>
      <ProgressClient />
    </Suspense>
  );
}
