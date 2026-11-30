import type { Metadata } from "next";
import { Suspense } from "react";
import { PlanClient } from "./plan-client";

export const metadata: Metadata = { title: "My Plan" };

/** 2026-11-30: loads in the browser from the API (plan-client.tsx). */
export default function Page() {
  return (
    <Suspense>
      <PlanClient />
    </Suspense>
  );
}
