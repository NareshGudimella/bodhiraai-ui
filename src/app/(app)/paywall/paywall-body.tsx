"use client";

import Link from "next/link";
import { forgetBranding } from "@/lib/branding";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { LoadFailed } from "@/components/browser-page";
import { logout } from "@/lib/auth-actions";
import type { billingApi } from "@/lib/billing-api";
import { homeFor } from "@/lib/roles";
import type { User } from "@/lib/dal";
import { useBrowserData } from "@/lib/use-browser-data";
import { PaywallPlans, bestSaving } from "./paywall-plans";

/** 2026-11-30: loaded in the browser (not in legacy). Shown when a student's access has lapsed (legacy `subscribed` middleware → PaywallController::show). */
export function PaywallBody() {
  const router = useRouter();
  const me = useBrowserData<User>("/auth/me");
  const user = me.data;
  const student = user?.role === "student";
  const access = useBrowserData<{ has_access: boolean }>(
    student ? "/student/access" : null,
  );
  const individual = !!user && student && !user.school;
  const pw = useBrowserData<Awaited<ReturnType<typeof billingApi.paywall>>>(
    individual && access.data && !access.data.has_access
      ? "/billing/paywall"
      : null,
  );
  const goTo =
    // not in legacy (2026-12-06): an unfinished stepped sign-up resumes first (pages send 402 users here before the shell redirects).
    user?.signup_step
      ? "/register/student"
      : user && !student
      ? homeFor(user.role)
      : access.data?.has_access
        ? "/app/dashboard"
        : null;
  useEffect(() => {
    if (goTo) router.replace(goTo);
  }, [goTo, router]);

  const failed = me.error ?? access.error ?? pw.error;
  if (failed)
    return (
      <LoadFailed
        error={failed}
        what="your plan"
        reload={() => {
          void me.reload();
          void access.reload();
          void pw.reload();
        }}
      />
    );
  if (!user || goTo || !access.data)
    return (
      <p className="text-center text-sm text-ink-3">Checking your plan…</p>
    );

  // School students are gated on their school's plan, which only the school can renew.
  if (user.school) {
    return (
      <div className="mx-auto max-w-md rounded-2xl bg-card p-8 text-center text-ink shadow-card ring-1 ring-line">
        <span
          aria-hidden
          className="mx-auto grid size-14 place-items-center rounded-2xl bg-primary-light text-2xl ring-1 ring-line"
        >
          🔒
        </span>
        <h1 className="mt-4 text-2xl font-semibold tracking-tight text-ink">
          Your access has paused
        </h1>
        <p className="mt-2 text-sm text-ink-2">
          {user.school.name}&apos;s plan isn&apos;t active right now. Please
          contact your school.
        </p>
        <form action={logout} onSubmit={forgetBranding} className="mt-6">
          <button className="w-full rounded-lg bg-card py-2 text-sm font-medium text-ink ring-1 ring-line transition hover:bg-primary-light">
            Log out
          </button>
        </form>
      </div>
    );
  }

  if (!pw.data)
    return (
      <p className="text-center text-sm text-ink-3">Checking your plan…</p>
    );
  const { subscription: sub, plans } = pw.data;
  return (
    <>
      <div className="mb-8 text-center">
        {sub?.status === "trialing" && !sub.in_trial && (
          <p className="mb-3 inline-block rounded-full bg-danger-light px-3 py-1 text-xs font-semibold tracking-wider text-danger ring-1 ring-inset ring-danger/25">
            ⏰ TRIAL ENDED
          </p>
        )}
        {sub?.in_trial && (
          <p className="mb-3 inline-block rounded-full bg-warning-light px-3 py-1 text-xs font-semibold tracking-wider text-warning ring-1 ring-inset ring-warning/25">
            {sub.days_remaining} TRIAL DAYS LEFT
          </p>
        )}
        <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">
          Pick a plan to keep learning
        </h1>
        <p className="mx-auto mt-2 max-w-lg text-ink-2">
          Cancel any time.
          {bestSaving(plans) > 0 && ` Annual billing saves up to ${bestSaving(plans)}%.`}
        </p>
      </div>
      <PaywallPlans plans={plans} />
      <div className="mt-9 text-center text-sm text-ink-3">
        Want to switch back to school account?{" "}
        <Link
          href="/login"
          className="font-semibold text-ink underline-offset-2 hover:underline"
        >
          Sign in
        </Link>
        {" · "}
        <form action={logout} onSubmit={forgetBranding} className="inline">
          <button className="font-semibold text-ink underline underline-offset-2">
            Sign out
          </button>
        </form>
      </div>
    </>
  );
}
