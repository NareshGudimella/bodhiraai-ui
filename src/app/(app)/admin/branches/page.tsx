import type { Metadata } from "next";
import { Suspense } from "react";
import { BranchesClient } from "./branches-client";

export const metadata: Metadata = { title: "Branches" };

/** 2026-11-30: loaded in the browser from the API (branches-client.tsx), not by the web server. Branches are the institution admin's alone: proxy.ts (ROLE_AREAS) sends other roles away. */
export default function AdminBranchesPage() {
  return (
    <Suspense>
      <BranchesClient />
    </Suspense>
  );
}
