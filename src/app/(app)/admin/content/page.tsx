import type { Metadata } from "next";
import { Suspense } from "react";
import { AdminContentClient } from "./content-client";

export const metadata: Metadata = { title: "Course library" };

/** 2026-11-30: loaded in the browser (not in legacy), see content-client.tsx. */
export default function AdminContentPage() {
  return (
    <Suspense>
      <AdminContentClient />
    </Suspense>
  );
}
