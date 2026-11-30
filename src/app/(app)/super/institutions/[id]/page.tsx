import { Suspense } from "react";
import { SchoolClient } from "./school-client";

/** 2026-11-30: loaded in the browser from the API (school-client.tsx), not by the web server. */
export default function SuperSchoolPage() {
  return (
    <Suspense>
      <SchoolClient />
    </Suspense>
  );
}
