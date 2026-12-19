"use client";

import { useRouter } from "next/navigation";
import Script from "next/script";
import { useActionState, useEffect, useState } from "react";
import { FormMessage } from "@/components/form";
import { adminCheckout, type CheckoutPayload } from "@/lib/billing-actions";

const ucfirst = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

export type PlanOption = {
  key: string;
  name: string;
  tagline: string | null;
  features: string[];
  rupees: number;
  /** ₹ for a year; absent when the plan is monthly only. not in legacy (2026-12-19) */
  yearly?: number;
  featured?: boolean;
};

/**
 * The plan options (legacy `billing.school`); a paid plan opens the gateway
 * checkout (legacy `billing.checkout`) in place.
 * Difference from legacy (2026-11-29): the price shown is the one checkout charges.
 * Legacy printed the rupee price divided by 100 (₹250 for Pro, charged ₹24,999).
 * Each card also lists the plan's features, and moving down a plan asks first.
 */
export function PlanPicker({
  plans,
  current,
  due,
  expired,
  expires,
  contact,
  onChanged,
}: {
  plans: PlanOption[];
  current: string;
  /** not in legacy (2026-12-19): the plan was never paid / its end date has passed. */
  due: boolean;
  expired: boolean;
  /** The current end date, for display. */
  expires: string | null;
  /** Fills in Razorpay's own form, so the payer doesn't type it again. */
  contact: { name?: string; email?: string; contact?: string };
  onChanged: () => void;
}) {
  const [state, action, pending] = useActionState(adminCheckout, undefined);
  const [cycle, setCycle] = useState<"monthly" | "yearly">("monthly");
  // Switching to Free finishes at once; the billing page loads in the browser, so it reloads here (a paid plan goes on to the gateway).
  useEffect(() => {
    if (state?.ok && !state.payload) onChanged();
  }, [state, onChanged]);
  if (state?.payload) return <Checkout payload={state.payload} contact={contact} />;
  const error = state?.errors ? Object.values(state.errors)[0]?.[0] : undefined;
  const now = plans.find((p) => p.key === current)?.rupees ?? 0;
  const anyYearly = plans.some((p) => p.yearly);
  return (
    <>
      {error ? (
        <p
          role="alert"
          className="mb-3 rounded-lg bg-danger-light px-3 py-2 text-sm text-danger"
        >
          {error}
        </p>
      ) : (
        <div className="mb-3 empty:hidden">
          <FormMessage state={state} />
        </div>
      )}
      {anyYearly && (
        <div role="group" aria-label="Billing cycle" className="mb-4 inline-flex gap-1 rounded-lg bg-page p-1 ring-1 ring-line">
          {(["monthly", "yearly"] as const).map((c) => (
            <button key={c} type="button" aria-pressed={cycle === c} onClick={() => setCycle(c)} className={`rounded-md px-4 py-1.5 text-sm font-medium ${cycle === c ? "bg-brand text-on-brand" : "text-ink-2 hover:bg-primary-light"}`}>
              {ucfirst(c)}
            </button>
          ))}
        </div>
      )}
      <div className="grid gap-4 [&>*]:min-w-0 sm:grid-cols-2 xl:grid-cols-4">
        {plans.map((p) => {
          const active = p.key === current;
          const up = p.rupees > now;
          const yearly = cycle === "yearly" && !!p.yearly;
          const price = yearly ? p.yearly! : p.rupees;
          const off = yearly ? Math.round((1 - price / (p.rupees * 12)) * 100) : 0;
          return (
            <div
              key={p.key}
              className={`relative flex flex-col rounded-2xl p-5 ring-1 transition ${active ? "bg-primary-light/50 ring-2 ring-primary-dark" : "bg-card ring-line hover:ring-ink-3/50"}`}
            >
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-semibold uppercase tracking-[0.12em] text-ink-3">
                  {p.name}
                </p>
                {active ? (
                  <span className="rounded-full bg-brand px-2 py-0.5 text-[10px] font-semibold text-on-brand">
                    Current
                  </span>
                ) : (
                  p.featured && (
                    <span className="rounded-full bg-success/10 px-2 py-0.5 text-[10px] font-semibold text-success ring-1 ring-inset ring-success/25">
                      Popular
                    </span>
                  )
                )}
              </div>
              <p className="mt-2 text-2xl font-semibold tabular-nums tracking-tight text-ink">
                {p.rupees === 0
                  ? "Free"
                  : `₹${price.toLocaleString("en-IN")}`}
              </p>
              <p className="text-xs text-ink-3">
                {p.rupees === 0
                  ? "\u00a0"
                  : yearly
                    ? `per year${off > 0 ? ` · save ${off}%` : ""}`
                    : cycle === "yearly"
                      ? "per month · no yearly price"
                      : "per month"}
              </p>
              {p.tagline && (
                <p className="mt-2 text-[13px] text-ink-2">{p.tagline}</p>
              )}
              {p.features.length > 0 && (
                <ul className="mt-3 space-y-1.5 text-[13px] text-ink-2">
                  {p.features.map((f) => (
                    <li key={f} className="flex items-start gap-2">
                      <svg
                        aria-hidden
                        viewBox="0 0 20 20"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2.2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        className="mt-0.5 size-3.5 shrink-0 text-success"
                      >
                        <path d="m4.5 10.5 3.5 3.5 7.5-8" />
                      </svg>
                      {f}
                    </li>
                  ))}
                </ul>
              )}
              <div aria-hidden className="min-h-4 flex-1" />
              {(active && p.rupees === 0) || (due && p.rupees === 0) ? (
                <p className="mt-4 rounded-lg bg-card py-2 text-center text-xs font-medium text-ink-3 ring-1 ring-inset ring-line">
                  {active ? "Your current plan" : "Pay a plan first"}
                </p>
              ) : (
                <form
                  action={action}
                  className="mt-4"
                  onSubmit={(e) => {
                    if (
                      !active &&
                      !due &&
                      !up &&
                      !confirm(
                        `Move to ${p.name}? Features and limits above it stop when you switch.`,
                      )
                    )
                      e.preventDefault();
                  }}
                >
                  <input type="hidden" name="plan" value={p.key} />
                  <input type="hidden" name="cycle" value={yearly ? "yearly" : "monthly"} />
                  {active && !due && !expired && expires && (
                    <p className="mb-2 text-center text-xs text-ink-3">
                      Adds {yearly ? "a year" : "30 days"} after {expires}
                    </p>
                  )}
                  <button
                    type="submit"
                    disabled={pending}
                    className={`w-full rounded-lg py-2 text-xs font-semibold transition disabled:opacity-60 ${up || active ? "bg-brand text-on-brand hover:bg-brand-mid" : "bg-card text-ink ring-1 ring-inset ring-line hover:bg-primary-light"}`}
                  >
                    {active || due
                      ? `${due || expired ? "Pay" : "Renew for"} ₹${price.toLocaleString("en-IN")} →`
                      : up
                      ? `Upgrade to ${p.name} →`
                      : p.rupees === 0
                        ? "Switch to Free"
                        : `Switch to ${p.name}`}
                  </button>
                </form>
              )}
            </div>
          );
        })}
      </div>
    </>
  );
}

function Checkout({ payload: p, contact }: { payload: CheckoutPayload; contact: { name?: string; email?: string; contact?: string } }) {
  const router = useRouter();
  const launch = () => {
    const Razorpay = (
      window as unknown as {
        Razorpay?: new (o: Record<string, unknown>) => { open(): void };
      }
    ).Razorpay;
    if (!Razorpay) return;
    new Razorpay({
      key: p.key_id,
      amount: p.amount_paise,
      currency: p.currency,
      order_id: p.order_id,
      name: "Bodhira.ai",
      description: "Subscription payment",
      prefill: contact,
      handler: () =>
        router.push(`/app/billing/success?payment_id=${p.payment_id}`),
      modal: { ondismiss: () => router.push("/app/billing/cancel") },
    }).open();
  };
  const label = "text-[11px] font-medium uppercase tracking-wide text-ink-3";
  return (
    <div>
      <h3 className="text-lg font-semibold tracking-tight text-ink">
        Complete your payment
      </h3>
      <p className="mt-1 text-sm text-ink-3">
        Gateway: <b className="text-ink-2">{ucfirst(p.gateway)}</b>
      </p>
      <div className="mt-4 grid grid-cols-2 gap-3 text-sm">
        <div>
          <p className={label}>Amount</p>
          <p className="text-2xl font-semibold tabular-nums">
            ₹
            {(p.amount_paise / 100).toLocaleString("en-US", {
              minimumFractionDigits: 2,
            })}
          </p>
        </div>
        <div>
          <p className={label}>Payment ID</p>
          <p className="font-mono">{p.payment_id}</p>
        </div>
        <div className="col-span-2">
          <p className={label}>
            {p.gateway === "razorpay" ? "Order" : "Session"} ID
          </p>
          <p className="break-all font-mono">
            {p.order_id ?? p.session_id ?? "—"}
          </p>
        </div>
      </div>
      {p.demo ? (
        <p className="mt-4 rounded-lg bg-warning-light p-3 text-sm text-warning ring-1 ring-inset ring-warning/25">
          <b>Demo mode.</b> No real charge will happen — gateway credentials are
          not configured. Set{" "}
          <code className="font-mono text-xs">
            {p.gateway === "razorpay"
              ? "RAZORPAY_KEY_ID + RAZORPAY_KEY_SECRET"
              : "STRIPE_SECRET"}
          </code>{" "}
          in <code>.env</code> to enable live checkout.
        </p>
      ) : p.gateway === "stripe" && p.checkout_url ? (
        <a
          href={p.checkout_url}
          className="mt-4 block rounded-lg bg-brand py-3 text-center font-bold text-on-brand hover:bg-brand-mid"
        >
          Pay with Stripe →
        </a>
      ) : p.gateway === "razorpay" ? (
        <>
          {p.key_id && (
            <Script
              src="https://checkout.razorpay.com/v1/checkout.js"
              strategy="lazyOnload"
            />
          )}
          <button
            type="button"
            onClick={launch}
            className="mt-4 w-full rounded-lg bg-brand py-3 font-bold text-on-brand hover:bg-brand-mid"
          >
            Pay with Razorpay →
          </button>
        </>
      ) : null}
      {/* A full load resets the picker (legacy: a link back to the billing page). */}
      <a
        href="/app/billing"
        className="mt-3 block text-center text-sm text-ink-3 hover:text-ink-2"
      >
        ← Cancel
      </a>
    </div>
  );
}
