import type { Metadata } from "next";
import { Suspense } from "react";
import { BillingClient } from "./billing-client";

export const metadata: Metadata = { title: "Plan & billing" };

/** 2026-11-30: loaded in the browser from the API (billing-client.tsx), not by the web server. Billing is the institution admin's alone: proxy.ts (ROLE_AREAS) sends other roles away. Plan changes stay Server Actions (payments). */
export default function AdminBillingPage() {
  return (
    <Suspense>
      <BillingClient />
    </Suspense>
  );
}
