import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { Suspense } from "react";
import { Flash } from "@/components/flash";
import { ApiError } from "@/lib/api";
import { billingApi } from "@/lib/billing-api";
import { canonical } from "@/lib/canonical";
import { requireRole } from "@/lib/dal";
import { paise } from "@/lib/money";
import { PayForm } from "./pay-form";

export const metadata: Metadata = { title: "Complete payment" };

const LOCK = "M6 9V7a4 4 0 1 1 8 0v2M5 9h10a1 1 0 0 1 1 1v6a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1v-6a1 1 0 0 1 1-1Z";

/** Legacy CheckoutController::show (`billing.checkout-individual`). Not behind the paywall. */
export default function CheckoutPage({ params, searchParams }: PageProps<"/checkout/[subscription]">) {
  return (
    <main className="flex-1 bg-page px-4 py-10 text-ink sm:py-14">
      <div className="mx-auto max-w-4xl">
        <div className="mb-8">
          <Link href="/pricing" className="text-sm font-medium text-ink-3 hover:text-ink hover:underline">← Change plan</Link>
          <p className="mt-4 text-xs font-semibold uppercase tracking-[0.14em] text-ink-3">Checkout</p>
          <h1 className="mt-1 text-3xl font-semibold tracking-tight">Complete your payment</h1>
          <p className="mt-1 text-sm text-ink-2">One last step.</p>
        </div>
        <Suspense fallback={<div aria-busy="true" className="h-80 animate-pulse rounded-2xl bg-card ring-1 ring-line"><span className="sr-only">Loading your order…</span></div>}>
          <Summary params={params} searchParams={searchParams} />
        </Suspense>
      </div>
    </main>
  );
}

async function Summary({ params, searchParams }: PageProps<"/checkout/[subscription]">) {
  const user = await requireRole("student");
  const { subscription } = await params;
  const cycle = (await searchParams).cycle;
  let s;
  try {
    s = await billingApi.checkout(subscription, typeof cycle === "string" ? cycle : "");
  } catch (e) {
    // No plan to pay for: back to pricing, as legacy does.
    if (e instanceof ApiError && e.status === 422) redirect("/pricing");
    if (e instanceof ApiError && (e.status === 403 || e.status === 404)) notFound();
    throw e;
  }
  canonical(subscription, s.subscription.public_id, "/app/checkout", typeof cycle === "string" ? `?cycle=${encodeURIComponent(cycle)}` : "");
  const line = "flex justify-between gap-3 py-2.5 text-sm text-ink-2";
  return (
    <div className="space-y-5">
      <Flash />
      {s.demo_mode && (
        <p className="rounded-xl bg-warning-light px-4 py-3 text-xs leading-relaxed text-warning ring-1 ring-inset ring-warning/25">
          <b>Demo mode.</b> No real charge will happen — Razorpay keys are not configured. Set{" "}
          <code className="font-mono">RAZORPAY_KEY_ID + RAZORPAY_KEY_SECRET</code> in <code>.env</code> to enable live checkout.
        </p>
      )}
      <div className="grid gap-5 [&>*]:min-w-0 md:grid-cols-[minmax(0,1fr)_20rem]">
        <section aria-labelledby="order-title" className="rounded-2xl bg-card p-6 shadow-card ring-1 ring-line sm:p-7">
          <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-ink-3">Order summary</p>
          <div className="mt-3 flex flex-wrap items-start justify-between gap-3">
            <div className="min-w-0">
              <h2 id="order-title" className="text-xl font-semibold tracking-tight">{s.plan.name}</h2>
              <p className="text-sm text-ink-2">{s.plan.tagline}</p>
            </div>
            <span className="rounded-full bg-primary-light px-2.5 py-0.5 text-xs font-medium text-ink-2 ring-1 ring-inset ring-line">
              {s.cycle === "yearly" ? "Yearly" : "Monthly"} billing
            </span>
          </div>
          <div className="mt-6 divide-y divide-line border-t border-line">
            <p className={line}><span>{s.plan.name} ({s.cycle})</span><span className="tabular-nums text-ink">{paise(s.amount_paise)}</span></p>
            <p className={line}><span>GST ({Math.round(s.tax_rate_pct)}%)</span><span className="tabular-nums text-ink">{paise(s.tax_paise)}</span></p>
            <p className="flex justify-between gap-3 pt-4 text-lg font-semibold">
              <span>Total due today</span><span className="tabular-nums">{paise(s.total_paise)}</span>
            </p>
          </div>
        </section>
        <section aria-label="Payment" className="h-fit rounded-2xl bg-card p-6 shadow-card ring-1 ring-line">
          <p className="text-xs font-medium text-ink-3">You pay</p>
          <p className="mt-0.5 text-3xl font-semibold tabular-nums tracking-tight">{paise(s.total_paise)}</p>
          <p className="text-xs text-ink-3">incl. GST · {s.cycle === "yearly" ? "billed yearly" : "billed monthly"}</p>
          <PayForm
            subscriptionId={s.subscription.id}
            cycle={s.cycle}
            demo={s.demo_mode}
            keyId={s.key_id}
            orderId={s.order_id}
            totalPaise={s.total_paise}
            description={`${s.plan.name} · ${s.cycle}`}
            buyer={{ name: user.name, email: user.email }}
          />
          <p className="mt-4 flex items-center justify-center gap-1.5 text-[11px] text-ink-3">
            <svg aria-hidden viewBox="0 0 20 20" className="size-3.5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"><path d={LOCK} /></svg>
            {s.demo_mode ? "Demo checkout, nothing is charged" : "Secure payment by Razorpay"}
          </p>
          <p className="mt-4 border-t border-line pt-4 text-xs leading-relaxed text-ink-3">
            {/* not in legacy (2026-11-30): dropped "Cancel anytime from your account settings": settings has no cancel (nor does the API). */}
            Your invoice will be emailed to <b className="break-all text-ink-2">{user.email}</b> the moment payment clears.
          </p>
        </section>
      </div>
    </div>
  );
}
