import { Suspense } from "react";
import { AdminHomeClient } from "./dashboard-client";

/** 2026-11-30: loaded in the browser from the API (dashboard-client.tsx), not by the web server. */
export default function AdminHome() {
  return (
    <Suspense>
      <AdminHomeClient />
    </Suspense>
  );
}
