import type { Metadata } from "next";
import { Suspense } from "react";
import { NewResourceClient } from "./new-resource-client";

export const metadata: Metadata = { title: "Web Studio" };

/** 2026-11-30: loads in the browser from the API (new-resource-client.tsx). */
export default function Page() {
  return (
    <Suspense>
      <NewResourceClient />
    </Suspense>
  );
}
