import type { Metadata } from "next";
import { Suspense } from "react";
import { CheckoutSuccessClient } from "./success-client";

export const metadata: Metadata = { title: "Payment successful" };

/** 2026-11-30: loads in the browser from the API (success-client.tsx). */
export default function Page() {
  return (
    <Suspense>
      <CheckoutSuccessClient />
    </Suspense>
  );
}
