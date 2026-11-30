import type { Metadata } from "next";
import { Suspense } from "react";
import { SuperHomeClient } from "./super-home-client";

export const metadata: Metadata = { title: "Dashboard" };

/** 2026-11-30: loaded in the browser from the API (super-home-client.tsx), not by the web server. */
export default function SuperAdminHome() {
  return (
    <Suspense>
      <SuperHomeClient />
    </Suspense>
  );
}
