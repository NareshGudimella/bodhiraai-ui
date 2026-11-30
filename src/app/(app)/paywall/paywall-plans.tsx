"use client";

import { useActionState, useState } from "react";
import { CycleToggle, type Cycle } from "@/components/billing/cycle-toggle";
import { paywallCheckout } from "@/lib/billing-actions";
import type { IndividualPlan } from "@/lib/billing-api";
import { yearlySavingPct } from "@/lib/plan-savings";

/** not in legacy (2026-11-30): legacy hard-coded "save 16%" / "~30%" / "2 months"; this is the plans' real best yearly saving. */
export const bestSaving = (plans: Record<string, IndividualPlan>) =>
  Math.max(0, ...Object.values(plans).map((p) => yearlySavingPct({ monthly_price: p.monthly, yearly_price: p.yearly })));

/** The paywall's B2C plans with the cycle switch; choosing one activates it. */
export function PaywallPlans({ plans }: { plans: Record<string, IndividualPlan> }) {
  const [cycle, setCycle] = useState<Cycle>("monthly");
  const [state, action, pending] = useActionState(paywallCheckout, undefined);
  return (
    <>
      <div className="mb-7 flex justify-center">
        <CycleToggle cycle={cycle} onChange={setCycle} saving={bestSaving(plans) ? `· save up to ${bestSaving(plans)}%` : ""} />
      </div>
      {state?.message && (
        <p role="alert" className="mx-auto mb-4 max-w-md rounded-lg bg-danger-light px-3 py-2 text-center text-sm text-danger">
          {Object.values(state.errors ?? {})[0]?.[0] ?? state.message}
        </p>
      )}
      <div className="grid gap-6 pt-3 [&>*]:min-w-0 sm:grid-cols-2">
        {Object.entries(plans).map(([key, plan]) => {
          const featured = key === "individual_premium";
          return (
            <article
              key={key}
              className={`relative flex flex-col gap-3 rounded-2xl bg-card p-7 text-ink shadow-card ${featured ? "ring-2 ring-primary-dark" : "ring-1 ring-line"}`}
            >
              {featured && (
                <span className="absolute -top-3 left-7 rounded-full bg-brand px-3 py-1 text-[11px] font-semibold tracking-wider text-on-brand shadow-xs">MOST POPULAR</span>
              )}
              <p className="text-xs font-semibold uppercase tracking-[0.14em] text-ink-3">{plan.tagline}</p>
              <h2 className="text-xl font-semibold tracking-tight">{plan.name}</h2>
              <p className="flex items-baseline gap-1.5 border-b border-line pb-4">
                <span className="text-4xl font-semibold tabular-nums tracking-tight">₹{plan[cycle]}</span>
                <span className="text-sm font-medium text-ink-3">/ {cycle === "yearly" ? "year" : "month"}</span>
              </p>
              <ul className="space-y-2 text-sm text-ink-2">
                {plan.features.map((f) => (
                  <li key={f} className="flex gap-2"><span aria-hidden className="grid size-4.5 shrink-0 place-items-center rounded-full bg-success/10 text-[10px] font-bold text-success">✓</span>{f}</li>
                ))}
              </ul>
              <form action={action} className="mt-auto pt-2">
                <input type="hidden" name="plan" value={key} />
                <input type="hidden" name="cycle" value={cycle} />
                <button
                  type="submit"
                  disabled={pending}
                  className={`w-full rounded-xl py-2.5 text-sm font-semibold transition disabled:opacity-60 ${
                    featured ? "bg-brand text-on-brand shadow-xs hover:bg-brand-mid" : "bg-card text-ink ring-1 ring-line hover:bg-primary-light"
                  }`}
                >
                  Choose {plan.name} →
                </button>
              </form>
            </article>
          );
        })}
      </div>
    </>
  );
}
