import { Suspense } from "react";
import { SubjectClient } from "./subject-client";

/** 2026-11-30: loads in the browser from the API (subject-client.tsx). */
export default function SubjectPage() {
  return (
    <Suspense>
      <SubjectClient />
    </Suspense>
  );
}
