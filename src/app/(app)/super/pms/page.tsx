import type { Metadata } from "next";
import { Suspense } from "react";
import { PmsClient } from "./pms-client";

export const metadata: Metadata = { title: "PMS" };

/**
 * not in legacy (2026-12-03): the super admin's sign-up switch, free trial or
 * direct payment. Loaded in the browser from the API (pms-client.tsx); the API
 * allows super admins only.
 */
export default function PmsPage() {
  return (
    <Suspense>
      <PmsClient />
    </Suspense>
  );
}
