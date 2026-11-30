import { Suspense } from "react";
import { AdminClassClient } from "./class-client";

/** 2026-11-30: loaded in the browser from the API (class-client.tsx), not by the web server. */
export default function AdminClassPage() {
  return (
    <Suspense>
      <AdminClassClient />
    </Suspense>
  );
}
