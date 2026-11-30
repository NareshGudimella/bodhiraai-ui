import type { Metadata } from "next";
import { Suspense } from "react";
import { BadgesClient } from "./badges-client";

export const metadata: Metadata = { title: "Badges" };

/** 2026-11-30: loads in the browser from the API (badges-client.tsx). */
export default function Page() {
  return (
    <Suspense>
      <BadgesClient />
    </Suspense>
  );
}
