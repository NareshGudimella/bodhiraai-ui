import type { Metadata } from "next";
import { Suspense } from "react";
import { LiveClient } from "./live-client";

export const metadata: Metadata = { title: "Live classes" };

/** 2026-11-30: loaded in the browser from the API (live-client.tsx), not by the web server. */
export default function TeacherLivePage() {
  return (
    <Suspense>
      <LiveClient />
    </Suspense>
  );
}
