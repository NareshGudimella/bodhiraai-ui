import type { Metadata } from "next";
import { Suspense } from "react";
import { ClassesClient } from "./classes-client";

export const metadata: Metadata = { title: "Classes" };

/** 2026-11-30: loaded in the browser from the API (classes-client.tsx), not by the web server. */
export default function ClassesPage() {
  return (
    <Suspense>
      <ClassesClient />
    </Suspense>
  );
}
