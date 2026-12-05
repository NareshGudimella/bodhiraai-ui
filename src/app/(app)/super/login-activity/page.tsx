import type { Metadata } from "next";
import { Suspense } from "react";
import { LoginActivityClient } from "./login-activity-client";

export const metadata: Metadata = { title: "Login activity" };

/** not in legacy (2026-12-05): sign-in history and security dashboard (super admin). Loaded in the browser from the API. */
export default function Page() {
  return (
    <Suspense>
      <LoginActivityClient />
    </Suspense>
  );
}
