import type { Metadata } from "next";
import { Suspense } from "react";
import { EditPostClient } from "./edit-post-client";

export const metadata: Metadata = { title: "Edit post" };

/** 2026-11-30: loads in the browser from the API (edit-post-client.tsx). */
export default function Page() {
  return (
    <Suspense>
      <EditPostClient />
    </Suspense>
  );
}
