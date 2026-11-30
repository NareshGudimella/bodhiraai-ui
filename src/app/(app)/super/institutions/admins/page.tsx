import { Suspense } from "react";
import { AdminsRedirect } from "./admins-redirect-client";

/** 2026-11-30: loaded in the browser from the API (admins-redirect-client.tsx), not by the web server. */
export default function Page() {
  return (
    <Suspense>
      <AdminsRedirect />
    </Suspense>
  );
}
