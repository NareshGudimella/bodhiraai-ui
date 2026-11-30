import type { Metadata } from "next";
import { Suspense } from "react";
import { NewAssignmentClient } from "./new-client";

export const metadata: Metadata = { title: "New assignment" };

/** 2026-11-30: loaded in the browser from the API (new-client.tsx), not by the web server. */
export default function NewAssignmentPage() {
  return (
    <Suspense>
      <NewAssignmentClient />
    </Suspense>
  );
}
