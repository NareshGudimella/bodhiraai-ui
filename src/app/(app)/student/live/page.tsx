import type { Metadata } from "next";
import { Suspense } from "react";
import { LiveClient } from "./live-client";

export const metadata: Metadata = { title: "Live classes" };

/** 2026-11-30: loads in the browser from the API (live-client.tsx). */
export default function Page() {
  return (
    <Suspense>
      <LiveClient />
    </Suspense>
  );
}
