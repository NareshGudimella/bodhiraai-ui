import type { Metadata } from "next";
import { Suspense } from "react";
import { CurriculumClient } from "./curriculum-client";

export const metadata: Metadata = { title: "Curriculum" };

/** 2026-11-30: loaded in the browser from the API (curriculum-client.tsx), not by the web server.  */
export default function Page() {
  return (
    <Suspense>
      <CurriculumClient />
    </Suspense>
  );
}
