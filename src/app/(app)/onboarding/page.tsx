import type { Metadata } from "next";
import { Suspense } from "react";
import { Flash } from "@/components/flash";
import { Onboarding } from "./onboarding";

export const metadata: Metadata = { title: "Finish setting up", robots: { index: false, follow: false } };

/** not in legacy (2026-12-05): students added by their school finish their account here before the dashboard. Loaded in the browser (onboarding.tsx). */
export default function OnboardingPage() {
  return (
    <div className="min-h-dvh bg-page px-4 py-8 sm:py-12">
      <div className="mx-auto w-full max-w-2xl space-y-6">
        <Suspense>
          <Flash />
        </Suspense>
        <Suspense>
          <Onboarding />
        </Suspense>
      </div>
    </div>
  );
}
