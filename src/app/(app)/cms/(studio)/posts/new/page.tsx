import type { Metadata } from "next";
import { Suspense } from "react";
import { NewPostClient } from "./new-post-client";

export const metadata: Metadata = { title: "New post" };

/** 2026-11-30: loads in the browser from the API (new-post-client.tsx). */
export default function Page() {
  return (
    <Suspense>
      <NewPostClient />
    </Suspense>
  );
}
