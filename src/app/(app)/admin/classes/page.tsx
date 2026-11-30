import type { Metadata } from "next";
import { Suspense } from "react";
import { ClassesClient } from "./classes-client";

export const metadata: Metadata = { title: "Classes" };

/** 2026-11-30: loaded in the browser from the API (classes-client.tsx), not by the web server. Creating a class stays a Server Action (redirects to the new class). */
export default function AdminClassesPage() {
  return (
    <Suspense>
      <ClassesClient />
    </Suspense>
  );
}
