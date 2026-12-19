import type { Metadata } from "next";
import { Suspense } from "react";
import { AuditLogClient } from "./audit-log-client";

export const metadata: Metadata = { title: "Audit log" };

/** not in legacy (2026-12-05): the audit_logs table as a page (super admin). Loaded in the browser from the API. */
export default function Page() {
  return (
    <Suspense>
      <AuditLogClient />
    </Suspense>
  );
}
