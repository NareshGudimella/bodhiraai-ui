import type { Metadata } from "next";
import { Suspense } from "react";
import { LiveNewClient } from "./live-new-client";

export const metadata: Metadata = { title: "Schedule a live class" };

/** 2026-11-30: loaded in the browser from the API (live-new-client.tsx), not by the web server. */
export default function NewLivePage() {
  return (
    <Suspense>
      <LiveNewClient />
    </Suspense>
  );
}
