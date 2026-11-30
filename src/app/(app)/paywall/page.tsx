import type { Metadata } from "next";
import { Suspense } from "react";
import { PaywallBody } from "./paywall-body";

export const metadata: Metadata = { title: "Choose a plan" };

/** Shown when a student's access has lapsed (legacy `subscribed` middleware → PaywallController::show). 2026-11-30: loads in the browser (paywall-body.tsx). */
export default function PaywallPage() {
  return (
    <main className="flex-1 bg-page px-4 py-10 text-ink sm:py-14">
      <div className="mx-auto max-w-4xl">
        <Suspense
          fallback={
            <p className="text-center text-sm text-ink-3">
              Checking your plan…
            </p>
          }
        >
          <PaywallBody />
        </Suspense>
      </div>
    </main>
  );
}
