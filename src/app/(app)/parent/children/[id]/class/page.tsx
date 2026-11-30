import { Suspense } from "react";
import { ChildClassClient } from "./class-client";

/** 2026-11-30: loads in the browser from the API (class-client.tsx). */
export default function Page() {
  return (
    <Suspense>
      <ChildClassClient />
    </Suspense>
  );
}
