import type { Metadata } from "next";
import { Suspense } from "react";
import { SubscriptionsClient } from "./subscriptions-client";

export const metadata: Metadata = { title: "Subscriptions" };

/** 2026-11-30: loaded in the browser from the API (subscriptions-client.tsx), not by the web server.  */
export default function Page() {
  return (
    <Suspense>
      <SubscriptionsClient />
    </Suspense>
  );
}
