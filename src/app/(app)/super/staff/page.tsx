import type { Metadata } from "next";
import { Suspense } from "react";
import { StaffClient } from "./staff-client";

export const metadata: Metadata = { title: "Staff" };

/** 2026-11-30: loaded in the browser from the API (staff-client.tsx), not by the web server. */
export default function Page() {
  return (
    <Suspense>
      <StaffClient />
    </Suspense>
  );
}
