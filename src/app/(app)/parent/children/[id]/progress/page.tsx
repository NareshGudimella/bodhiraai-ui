import { Suspense } from "react";
import { ChildProgressClient } from "./progress-client";

/** 2026-11-30: loads in the browser from the API (progress-client.tsx). */
export default function Page() {
  return (
    <Suspense>
      <ChildProgressClient />
    </Suspense>
  );
}
