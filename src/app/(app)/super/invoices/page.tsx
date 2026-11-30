import type { Metadata } from "next";
import { Suspense } from "react";
import { InvoicesClient } from "./invoices-client";

export const metadata: Metadata = { title: "Invoices" };

/** 2026-11-30: loaded in the browser from the API (invoices-client.tsx), not by the web server.  */
export default function Page() {
  return (
    <Suspense>
      <InvoicesClient />
    </Suspense>
  );
}
