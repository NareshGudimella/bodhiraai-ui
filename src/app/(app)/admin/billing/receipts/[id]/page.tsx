import type { Metadata } from "next";
import { Suspense } from "react";
import { ReceiptClient } from "./receipt-client";

export const metadata: Metadata = { title: "Receipt" };

/** 2026-11-30: loaded in the browser from the API (receipt-client.tsx), not by the web server. Billing is the institution admin's alone: proxy.ts (ROLE_AREAS) sends other roles away. */
export default function ReceiptPage() {
  return (
    <Suspense>
      <ReceiptClient />
    </Suspense>
  );
}
