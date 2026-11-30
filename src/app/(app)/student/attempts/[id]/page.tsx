import { Suspense } from "react";
import { AttemptResultClient } from "./attempt-client";

/** 2026-11-30: loads in the browser from the API (attempt-client.tsx). */
export default function Page() {
  return (
    <Suspense>
      <AttemptResultClient />
    </Suspense>
  );
}
