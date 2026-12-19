import type { Metadata } from "next";
import { Suspense } from "react";
import { ReferralsClient } from "./referrals-client";

export const metadata: Metadata = { title: "Referrals" };

/** not in legacy (2026-12-05): who the app links (?ref=<code>) brought in. Loaded in the browser. */
export default function ReferralsPage() {
  return (
    <Suspense>
      <ReferralsClient />
    </Suspense>
  );
}
