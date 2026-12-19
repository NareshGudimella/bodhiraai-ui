import type { Metadata } from "next";
import { Suspense } from "react";
import { ReportsCatalogue } from "@/components/reports/reports-ui";

export const metadata: Metadata = { title: "Reports" };

/** not in legacy (2026-12-05): the report catalogue; loaded in the browser from /super/reports. */
export default function ReportsPage() {
  return (
    <Suspense>
      <ReportsCatalogue base="/app/reports" apiBase="/super/reports" audience="Super Admin" />
    </Suspense>
  );
}
