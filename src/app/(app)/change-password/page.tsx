import type { Metadata } from "next";
import { Suspense } from "react";
import { ChangePassword } from "./change-password";

export const metadata: Metadata = { title: "Change your password", robots: { index: false, follow: false } };

/** not in legacy (2026-12-05): outside the dashboards (like /app/onboarding). Anyone whose password was set by staff lands here until they change it. */
export default function ChangePasswordPage() {
  return (
    <div className="min-h-dvh bg-page px-4 py-8 sm:py-12">
      <div className="mx-auto w-full max-w-md space-y-6">
        <Suspense>
          <ChangePassword />
        </Suspense>
      </div>
    </div>
  );
}
