import type { Metadata } from "next";
import { Suspense } from "react";
import { ImportClient } from "./import-client";

export const metadata: Metadata = { title: "Import students" };

/** 2026-11-30: loaded in the browser from the API (import-client.tsx), not by the web server. Same roles as the whole admin area (admin, branch manager). */
export default function ImportStudentsPage() {
  return (
    <Suspense>
      <ImportClient />
    </Suspense>
  );
}
