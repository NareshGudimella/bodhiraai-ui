import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { logout } from "@/lib/auth-actions";
import { billingApi } from "@/lib/billing-api";
import { getCurrentUser } from "@/lib/dal";
import { homeFor } from "@/lib/roles";
import { studentApi } from "@/lib/student-api";
import { PaywallPlans } from "./paywall-plans";

export const metadata: Metadata = { title: "Choose a plan" };

/** Shown when a student's access has lapsed (legacy `subscribed` middleware → PaywallController::show). */
export default function PaywallPage() {
  return (
    <main className="flex-1 bg-page px-4 py-10 text-ink sm:py-14">
      <div className="mx-auto max-w-4xl">
        <Suspense fallback={<p className="text-center text-sm text-ink-3">Checking your plan…</p>}>
          <PaywallBody />
        </Suspense>
      </div>
    </main>
  );
}

async function PaywallBody() {
  const user = await getCurrentUser();
  if (user.role !== "student") redirect(homeFor(user.role));
  if ((await studentApi.access()).has_access) redirect("/app/dashboard");

  // School students are gated on their school's plan, which only the school can renew.
  if (user.school) {
    return (
      <div className="mx-auto max-w-md rounded-2xl bg-card p-8 text-center text-ink shadow-card ring-1 ring-line">
        <span aria-hidden className="mx-auto grid size-14 place-items-center rounded-2xl bg-primary-light text-2xl ring-1 ring-line">🔒</span>
        <h1 className="mt-4 text-2xl font-semibold tracking-tight text-ink">Your access has paused</h1>
        <p className="mt-2 text-sm text-ink-2">{user.school.name}&apos;s plan isn&apos;t active right now. Please contact your school.</p>
        <form action={logout} className="mt-6">
          <button className="w-full rounded-lg bg-card py-2 text-sm font-medium text-ink ring-1 ring-line transition hover:bg-primary-light">Log out</button>
        </form>
      </div>
    );
  }

  const { subscription: sub, plans } = await billingApi.paywall();
  return (
    <>
      <div className="mb-8 text-center">
        {sub?.status === "trialing" && !sub.in_trial && (
          <p className="mb-3 inline-block rounded-full bg-danger-light px-3 py-1 text-xs font-semibold tracking-wider text-danger ring-1 ring-inset ring-danger/25">⏰ TRIAL ENDED</p>
        )}
        {sub?.in_trial && (
          <p className="mb-3 inline-block rounded-full bg-warning-light px-3 py-1 text-xs font-semibold tracking-wider text-warning ring-1 ring-inset ring-warning/25">
            {sub.days_remaining} TRIAL DAYS LEFT
          </p>
        )}
        <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">Pick a plan to keep learning</h1>
        <p className="mx-auto mt-2 max-w-lg text-ink-2">Cancel any time. Annual saves you 2 months.</p>
      </div>
      <PaywallPlans plans={plans} />
      <div className="mt-9 text-center text-sm text-ink-3">
        Want to switch back to school account? <Link href="/login" className="font-semibold text-ink underline-offset-2 hover:underline">Sign in</Link>
        {" · "}
        <form action={logout} className="inline">
          <button className="font-semibold text-ink underline underline-offset-2">Sign out</button>
        </form>
      </div>
    </>
  );
}
