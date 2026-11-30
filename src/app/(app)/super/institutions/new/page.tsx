import type { Metadata } from "next";
import { Suspense } from "react";
import { NewSchoolClient } from "./new-school-client";

export const metadata: Metadata = { title: "Add institution" };

/** 2026-11-30: loaded in the browser from the API (new-school-client.tsx), not by the web server. */
export default function Page() {
  return (
    <Suspense>
      <NewSchoolClient />
    </Suspense>
  );
}
