import type { Metadata } from "next";
import { Suspense } from "react";
import { EnquiriesClient } from "./enquiries-client";

export const metadata: Metadata = { title: "Student enquiries" };

/** 2026-11-30: loaded in the browser from the API (enquiries-client.tsx), not by the web server. */
export default function EnquiriesPage() {
  return (
    <Suspense>
      <EnquiriesClient />
    </Suspense>
  );
}
