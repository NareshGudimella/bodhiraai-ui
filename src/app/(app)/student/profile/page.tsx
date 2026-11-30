import type { Metadata } from "next";
import { Suspense } from "react";
import { ProfileClient } from "./profile-client";

export const metadata: Metadata = { title: "Profile" };

/** 2026-11-30: loads in the browser from the API (profile-client.tsx). */
export default function Page() {
  return (
    <Suspense>
      <ProfileClient />
    </Suspense>
  );
}
