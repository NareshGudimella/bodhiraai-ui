import type { Metadata } from "next";
import { Suspense } from "react";
import { ReportRoute } from "@/components/reports/reports-ui";

export const metadata: Metadata = { title: "Report" };

/** not in legacy (2026-12-05): one report (filters, summary, chart, table, CSV, print); the name is read in the browser. */
export default function ReportPage() {
  return (
    <Suspense>
      <ReportRoute base="/app/reports" apiBase="/super/reports" />
    </Suspense>
  );
}
