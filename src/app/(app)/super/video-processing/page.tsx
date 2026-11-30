import type { Metadata } from "next";
import { Suspense } from "react";
import { VideoProcessingClient } from "./video-processing-client";

export const metadata: Metadata = { title: "Video processing" };

/** 2026-11-30: loaded in the browser from the API (video-processing-client.tsx), not by the web server. */
export default function Page() {
  return (
    <Suspense>
      <VideoProcessingClient />
    </Suspense>
  );
}
