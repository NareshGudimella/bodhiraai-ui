import type { Metadata } from "next";
import { Suspense } from "react";
import { NotificationsClient } from "@/components/inbox/notifications-client";

export const metadata: Metadata = { title: "Notifications" };

/** 2026-11-29: loads in the browser from the API (components/inbox/notifications-client.tsx). */
export default function StudentNotificationsPage() {
  return (
    <Suspense>
      <NotificationsClient basePath="/app/notifications" />
    </Suspense>
  );
}
