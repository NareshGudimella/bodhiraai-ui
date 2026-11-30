import { Suspense } from "react";
import { ChildPerformanceClient } from "./performance-client";

/** 2026-11-30: loads in the browser from the API (performance-client.tsx). */
export default function Page() {
  return (
    <Suspense>
      <ChildPerformanceClient />
    </Suspense>
  );
}
