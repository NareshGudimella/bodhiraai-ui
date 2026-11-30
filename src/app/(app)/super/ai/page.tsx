import type { Metadata } from "next";
import { Suspense } from "react";
import { SuperAiClient } from "./ai-client";

export const metadata: Metadata = { title: "AI usage" };

/** 2026-11-30: loaded in the browser from the API (ai-client.tsx), not by the web server. */
export default function Page() {
  return (
    <Suspense>
      <SuperAiClient />
    </Suspense>
  );
}
