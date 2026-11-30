import type { Metadata } from "next";
import { Suspense } from "react";
import { RevenueClient } from "./revenue-client";

export const metadata: Metadata = { title: "Revenue" };

/** 2026-11-30: loaded in the browser from the API (revenue-client.tsx), not by the web server.  */
export default function Page() {
  return (
    <Suspense>
      <RevenueClient />
    </Suspense>
  );
}
