import { Suspense } from "react";
import { ChildOverviewClient } from "./overview-client";

/** 2026-11-30: loads in the browser from the API (overview-client.tsx). */
export default function Page() {
  return (
    <Suspense>
      <ChildOverviewClient />
    </Suspense>
  );
}
