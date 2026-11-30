import type { Metadata } from "next";
import { Suspense } from "react";
import { PlannerClient } from "./planner-client";

export const metadata: Metadata = { title: "Planner" };

/** 2026-11-30: loads in the browser from the API (planner-client.tsx). */
export default function Page() {
  return (
    <Suspense>
      <PlannerClient />
    </Suspense>
  );
}
