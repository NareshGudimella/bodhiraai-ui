import type { Metadata } from "next";
import { Suspense } from "react";
import { PaymentStatusClient } from "./payment-status-client";

export const metadata: Metadata = { title: "Payment status" };

/** not in legacy (2026-12-05): payment gateway status dashboard. Loaded in the browser from the API. */
export default function Page() {
  return (
    <Suspense>
      <PaymentStatusClient />
    </Suspense>
  );
}
