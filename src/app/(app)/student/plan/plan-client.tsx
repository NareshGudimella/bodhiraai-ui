"use client";

import { useSearchParams } from "next/navigation";
import { PageHero, Panel } from "@/components/kit";
import { Pill } from "@/components/ui";
import { PageSkeleton, usePageData } from "@/components/browser-page";
import { useShell } from "@/components/client-shell";
import type { billingApi } from "@/lib/billing-api";
import { mjY } from "@/lib/money";
import { PlanCards } from "./plan-cards";
import { isActive } from "./active";

/** 2026-11-30: loaded in the browser (not in legacy). Legacy StudentController::plan + student/plan.blade.php: the current plan and all individual plans. */
export function PlanClient() {
  // not in legacy (2026-11-29): arriving from a Premium feature (?upgrade=ai|pdf) explains why.
  const upgrade = useSearchParams().get("upgrade");
  const { user } = useShell();
  const school = !!user?.school;
  const pw = usePageData<Awaited<ReturnType<typeof billingApi.paywall>>>(
    user && !school ? "/billing/paywall" : null,
    {},
    "your plan",
  );
  if (!user) return <PageSkeleton />;

  // Legacy hides "My Plan" from school students: their access comes from the school.
  if (user.school) {
    return (
      <div className="space-y-6">
        <PageHero
          icon="🏫"
          eyebrow="Membership"
          title="My Plan"
          subtitle="Your membership"
          chips={[{ label: "Active through school", tone: "success" }]}
        />
        <Panel title={`Covered by ${user.school.name}`} className="max-w-2xl">
          <p className="text-sm text-ink-2">
            Your access comes through your school, so there is no personal plan
            to manage.
          </p>
        </Panel>
      </div>
    );
  }

  if (pw.gate || !pw.data) return pw.gate ?? <PageSkeleton />;
  const { subscription: sub, plans } = pw.data;
  const currentKey = sub?.plan ?? null;
  const current =
    currentKey && plans[currentKey]
      ? { key: currentKey, ...plans[currentKey] }
      : null;
  const cycle = sub?.meta?.cycle === "yearly" ? "yearly" : "monthly";
  const renews = sub?.current_period_end ?? null;
  const active = isActive(sub);

  return (
    <div className="space-y-6">
      <PageHero
        icon="💳"
        eyebrow="Membership"
        title="My Plan"
        subtitle={[
          current?.name ?? "No active plan",
          renews && `Renews ${mjY(renews)}`,
        ]
          .filter(Boolean)
          .join(" · ")}
      />

      {current ? (
        <section className="rounded-2xl bg-[linear-gradient(120deg,#1A0A0C,#2A0E13_50%,#3D1520)] p-6 text-white shadow-card sm:p-8">
          <p className="text-xs font-extrabold uppercase tracking-widest text-primary">
            ✦ Current plan
          </p>
          <p className="mt-1 text-3xl font-black tracking-tight">
            {current.name}
          </p>
          <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-white/80">
            <Pill tone={active ? "success" : "neutral"}>
              {active ? "● Active" : "○ Lapsed"}
            </Pill>
            <span>
              ₹{current[cycle].toLocaleString("en-IN")} /{" "}
              {cycle === "yearly" ? "year" : "month"}
            </span>
            {renews && (
              <span>
                🗓 {active ? "Renews on" : "Expired on"} {mjY(renews)}
              </span>
            )}
          </div>
        </section>
      ) : (
        <Panel>
          <div className="flex items-center gap-4">
            <span
              aria-hidden
              className="grid size-12 shrink-0 place-items-center rounded-2xl bg-warning-light text-2xl ring-1 ring-warning/25"
            >
              🔓
            </span>
            <div>
              <p className="font-semibold text-ink">No active plan</p>
              <p className="text-sm text-ink-2">
                Choose a plan below to unlock your full syllabus.
              </p>
            </div>
          </div>
        </Panel>
      )}

      {(upgrade === "pdf" || upgrade === "ai") && (
        <p
          role="status"
          className="rounded-xl bg-primary-light px-4 py-3 text-sm text-ink ring-1 ring-primary/30"
        >
          ✦{" "}
          {upgrade === "pdf"
            ? "Downloading PDFs, like your report card,"
            : "The AI tutor"}{" "}
          is part of <strong>Individual Premium</strong>. Upgrade below to
          unlock it.
        </p>
      )}
      <div id="plans" className="scroll-mt-20">
        <PlanCards plans={plans} currentKey={currentKey} initialCycle={cycle} />
      </div>
      <p className="text-center text-xs text-ink-3">
        🔒 Secure checkout. Cancel anytime. Demo mode activates instantly until
        payment keys are configured.
      </p>
    </div>
  );
}
