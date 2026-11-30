import type { Metadata } from "next";
import { Suspense } from "react";
import { BillingClient } from "./billing-client";

export const metadata: Metadata = { title: "Payments" };

/** 2026-11-30: loaded in the browser from the API (billing-client.tsx), not by the web server.  */
export default function Page() {
  return (
    <Suspense>
      <BillingClient />
    </Suspense>
  );
}
