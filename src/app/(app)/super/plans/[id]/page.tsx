import type { Metadata } from "next";
import { Suspense } from "react";
import { EditPlanClient } from "./edit-plan-client";

export const metadata: Metadata = { title: "Edit plan" };

/** 2026-11-30: loaded in the browser from the API (edit-plan-client.tsx), not by the web server.  */
export default function Page() {
  return (
    <Suspense>
      <EditPlanClient />
    </Suspense>
  );
}
