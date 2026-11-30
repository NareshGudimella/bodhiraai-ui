import { Suspense } from "react";
import { ClassReportClient } from "./report-client";

/** 2026-11-30: loaded in the browser from the API (report-client.tsx), not by the web server. */
export default function ClassReport() {
  return (
    <Suspense>
      <ClassReportClient />
    </Suspense>
  );
}
