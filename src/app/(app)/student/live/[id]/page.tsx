import { Suspense } from "react";
import { LiveClassClient } from "./live-class-client";

/** 2026-11-30: loads in the browser from the API (live-class-client.tsx). */
export default function Page() {
  return (
    <Suspense>
      <LiveClassClient />
    </Suspense>
  );
}
