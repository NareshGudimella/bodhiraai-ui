import type { Metadata } from "next";
import { Suspense } from "react";
import { GradingClient } from "./grading-client";

export const metadata: Metadata = { title: "Grading" };

/** 2026-11-29: loads and saves in the browser from the API (grading-client.tsx). */
export default function GradingQueue() {
  return (
    <Suspense>
      <GradingClient />
    </Suspense>
  );
}
