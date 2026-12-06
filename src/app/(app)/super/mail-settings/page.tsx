import type { Metadata } from "next";
import { Suspense } from "react";
import { MailSettingsClient } from "./mail-settings-client";

export const metadata: Metadata = { title: "Email (SMTP or Amazon SES)" };

/** 2026-11-30: loaded in the browser from the API (mail-settings-client.tsx), not by the web server. */
export default function MailSettingsPage() {
  return (
    <Suspense>
      <MailSettingsClient />
    </Suspense>
  );
}
