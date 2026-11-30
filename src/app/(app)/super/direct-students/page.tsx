import type { Metadata } from "next";
import { Suspense } from "react";
import { DirectStudentsClient } from "./direct-students-client";

export const metadata: Metadata = { title: "Individual students" };

/** 2026-11-30: loaded in the browser from the API (direct-students-client.tsx), not by the web server. */
export default function Page() {
  return (
    <Suspense>
      <DirectStudentsClient />
    </Suspense>
  );
}
