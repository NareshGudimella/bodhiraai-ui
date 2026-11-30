import { Suspense } from "react";
import { LiveClassClient } from "./live-class-client";

/** 2026-11-30: loaded in the browser from the API (live-class-client.tsx), not by the web server. */
export default function TeacherLiveClassPage() {
  return (
    <Suspense>
      <LiveClassClient />
    </Suspense>
  );
}
