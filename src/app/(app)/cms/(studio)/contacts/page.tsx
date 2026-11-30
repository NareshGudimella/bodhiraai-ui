import type { Metadata } from "next";
import { Suspense } from "react";
import { ContactsClient } from "./contacts-client";

export const metadata: Metadata = { title: "Contact Messages" };

/** Legacy `cms.leads.contacts`. 2026-11-30: loads in the browser from the API (contacts-client.tsx). */
export default function Page() {
  return (
    <Suspense>
      <ContactsClient />
    </Suspense>
  );
}
