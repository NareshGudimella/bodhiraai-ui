import { Suspense } from "react";
import { ClassClient } from "./class-client";

/** 2026-11-30: loaded in the browser from the API (class-client.tsx), not by the web server. */
export default function ClassPage() {
  return (
    <Suspense>
      <ClassClient />
    </Suspense>
  );
}
