"use client";

import Link from "next/link";
import {
  EmptyState,
  PageHero,
  Panel,
  StatusPill,
  heroPrimary,
  heroSecondary,
} from "@/components/kit";
import { PageSkeleton, usePageData } from "@/components/browser-page";
import type { adminApi } from "@/lib/admin-api";
import type { billingApi } from "@/lib/billing-api";
import { mj, mjY, paise } from "@/lib/money";
import { useBrowserData } from "@/lib/use-browser-data";
import { Meter, plural } from "../admin-kit";
import { DeliveryBadges } from "../../super/billing/invoice-delivery";
import { InvoiceDownload } from "./invoice-download";
import { limitLines } from "@/lib/plan-limits";
import { PlanPicker, type PlanOption } from "./plan-picker";

type Billing = Awaited<ReturnType<typeof billingApi.school>>;
type Pricing = Awaited<ReturnType<typeof billingApi.pricing>>;
type Seats = Awaited<ReturnType<typeof adminApi.seats>>;
type Branches = Awaited<ReturnType<typeof adminApi.branches>>;
type Invoice = { id: number; number: string; plan_name: string; cycle: string; total_paise: number; status: string; issued_at: string | null; email_sent_at: string | null; whatsapp_sent_at: string | null; failed: boolean };

const TONES: Record<string, "success" | "warning" | "danger"> = {
  paid: "success",
  pending: "warning",
  failed: "danger",
};
const ucfirst = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
// Used when the plans table has no row for a key (Free never has one).
const FALLBACK: Record<
  string,
  { name: string; tagline: string; features: string[] }
> = {
  free: {
    name: "Free",
    tagline: "Try Bodhira with one class.",
    features: ["1 class", "Basic features", "Community support"],
  },
  starter: {
    name: "School Starter",
    tagline: "Up to 5 classes.",
    features: ["5 classes", "Email support", "Tests & assignments"],
  },
  pro: {
    name: "School Pro",
    tagline: "All modules unlocked.",
    features: [
      "Unlimited classes",
      "AI doubt solver",
      "Priority support",
      "Advanced analytics",
    ],
  },
  enterprise: {
    name: "School Enterprise",
    tagline: "Multi-campus.",
    features: [
      "Multi-campus",
      "Dedicated support",
      "Custom integrations",
      "SLA",
    ],
  },
};
const DAY = 86_400_000;
/** Whole days from now to `iso` (module-level so render stays pure). */
const daysUntil = (iso: string) =>
  Math.ceil((new Date(iso).getTime() - Date.now()) / DAY);

/**
 * Legacy BillingController::adminIndex (`billing.school`).
 * not in legacy (2026-11-29): usage against every limit, the plans with their features,
 * payment totals and receipts, and the billing details.
 */
export function BillingClient() {
  const {
    data: billing,
    gate,
    reload,
  } = usePageData<Billing>("/admin/billing", {}, "billing");
  // The rest only adds detail: when one fails, the page shows without it (as the server version did).
  const pricingRes = useBrowserData<Pricing>("/pricing");
  const seatsRes = useBrowserData<Seats>("/admin/users/seats");
  const branchesRes = useBrowserData<Branches>("/admin/branches");
  const invoicesRes = useBrowserData<Invoice[]>("/admin/billing/invoices"); // not in legacy (2026-12-05)
  if (gate) return gate;
  if (!billing || pricingRes.loading || seatsRes.loading || branchesRes.loading)
    return <PageSkeleton label="Loading billing" />;
  const { school, payments, pricing, gateway, configured, students_used } =
    billing;
  const gst = billing.gst_rate_pct ?? 0;
  const catalogue = pricingRes.data;
  const seats = seatsRes.data;
  const branches = branchesRes.data;
  const current = school?.plan ?? "free";
  // Names, taglines and features from Plans & pricing; the price is what checkout charges.
  const plans: PlanOption[] = Object.entries(pricing).map(([key, rupees]) => {
    const row = catalogue?.school.find((p) => p.key === `school_${key}`);
    const f = FALLBACK[key];
    return {
      key,
      rupees,
      yearly: billing.pricing_yearly?.[key],
      name: row?.name ?? f?.name ?? ucfirst(key),
      tagline: row?.tagline ?? f?.tagline ?? null,
      // not in legacy (2026-12-19): the plan's teacher, student and branch limits first
      features: [
        ...(row ? limitLines(row) : []),
        ...(row?.features ?? f?.features ?? []),
      ],
      featured: row?.is_featured,
    };
  });
  const plan = plans.find((p) => p.key === current);
  const higher = plans
    .filter((p) => p.rupees > (plan?.rupees ?? 0))
    .sort((a, b) => a.rupees - b.rupees)[0];
  const maxStudents = school?.max_students ?? 500;
  const paid = payments.filter((p) => p.status === "paid");
  const spent = paid.reduce((n, p) => n + p.amount_paise, 0);
  const lastPaid = paid[0];
  const expires = school?.plan_expires_at ?? null;
  const due = !!school?.payment_due; // not in legacy (2026-12-19)
  const days = expires ? daysUntil(expires) : null;
  const renewal = due
    ? { value: "Not paid", hint: "starts when you pay" }
    : days === null
      ? {
          value: current === "free" ? "—" : "No expiry",
          hint: current === "free" ? "free plan" : "set by Bodhira",
        }
      : days < 0
        ? { value: "Expired", hint: `on ${mjY(expires)}` }
        : {
            value: `${days} ${days === 1 ? "day" : "days"}`,
            hint: `renews ${mjY(expires)}`,
          };
  const limits = [
    { label: "Student seats", used: students_used, max: maxStudents },
    ...(seats
      ? [
          {
            label: "Teacher seats",
            used: seats.teachers_used,
            max: seats.teachers_max,
          },
        ]
      : []),
    ...(branches
      ? [
          {
            label: "Branches",
            used: branches.branches.length,
            max: branches.max_branches,
          },
        ]
      : []),
  ];
  const tight = limits.filter((l) => l.max > 0 && l.used / l.max >= 0.8);
  const place = [school?.address, school?.city, school?.state, school?.country]
    .filter(Boolean)
    .join(", ");

  return (
    <div className="space-y-6">
      {due && (
        <p role="status" className="rounded-xl bg-warning-light p-4 text-sm text-ink ring-1 ring-inset ring-warning/25">
          <b className="font-semibold">Plan not paid yet.</b> Pay your plan below to open the rest of your dashboard. After paying, it can take a minute to open:{" "}
          <button type="button" onClick={() => window.location.reload()} className="font-semibold underline">check again</button>.
        </p>
      )}
      <PageHero
        eyebrow="Plan & billing"
        title={plan?.name ?? ucfirst(current)}
        subtitle={plan?.tagline ?? "Manage your institution's subscription."}
        icon="💳"
        chips={[
          {
            label: ucfirst(school?.status ?? "unknown"),
            tone: school?.status === "active" ? "success" : "neutral",
          },
          ...(due ? [{ label: "Not paid yet", tone: "danger" as const }] : []),
          ...(days !== null && days < 0
            ? [{ label: "Plan expired", tone: "danger" as const }]
            : days !== null && days <= 14
              ? [{ label: `Renews in ${days} days`, tone: "warning" as const }]
              : []),
          ...(!configured
            ? [
                {
                  label: `Demo mode · ${ucfirst(gateway)}`,
                  tone: "warning" as const,
                },
              ]
            : []),
        ]}
        actions={
          <>
            {(due || current !== "free") && (
              <a href="#plans" className={heroPrimary}>
                {due || (days !== null && days <= 0) ? "Pay now" : "Renew"}
              </a>
            )}
            {higher && (
              <a href="#plans" className={heroSecondary}>
                See {higher.name} →
              </a>
            )}
          </>
        }
        stats={[
          {
            label: "Monthly",
            value:
              plan && plan.rupees > 0
                ? `₹${plan.rupees.toLocaleString("en-IN")}`
                : "Free",
            hint: plan && plan.rupees > 0 ? (gst > 0 ? `per month + ${gst}% GST` : "per month") : undefined,
          },
          { label: "Renewal", value: renewal.value, hint: renewal.hint },
          {
            label: "Paid to date",
            value: spent ? paise(spent, 0) : "₹0",
            hint: plural(paid.length, "payment"),
          },
          {
            label: "Last payment",
            value: lastPaid ? mj(lastPaid.created_at) : "—",
            hint: lastPaid ? paise(lastPaid.amount_paise, 0) : "none yet",
          },
        ]}
      />

      <div className="grid gap-6 [&>*]:min-w-0 xl:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
        <Panel
          title="Usage"
          subtitle="What your plan allows, and how much is in use"
        >
          <div className="space-y-5">
            {limits.map((l) => {
              const pct = l.max > 0 ? Math.round((l.used / l.max) * 100) : 0;
              return (
                <div key={l.label}>
                  <Meter
                    label={`${l.label} · ${l.used.toLocaleString("en-IN")} of ${l.max.toLocaleString("en-IN")}`}
                    value={pct}
                    color={
                      pct >= 90
                        ? "var(--danger)"
                        : pct >= 80
                          ? "var(--warning)"
                          : undefined
                    }
                  />
                  <p className="mt-1 text-xs text-ink-3">
                    {l.max - l.used > 0
                      ? `${(l.max - l.used).toLocaleString("en-IN")} left`
                      : "Limit reached"}
                  </p>
                </div>
              );
            })}
            {school?.ai_daily_token_limit !== undefined && (
              <p className="flex items-center justify-between rounded-lg bg-page px-3 py-2 text-sm ring-1 ring-line">
                <span className="text-ink-2">AI tutor allowance</span>
                <span className="font-medium tabular-nums text-ink">
                  {school.ai_daily_token_limit
                    ? `${school.ai_daily_token_limit.toLocaleString("en-IN")} tokens / day`
                    : "Not limited"}
                </span>
              </p>
            )}
            {tight.length > 0 && (
              <p className="rounded-lg bg-warning/10 px-3 py-2 text-xs text-ink-2 ring-1 ring-inset ring-warning/25">
                <strong className="font-semibold text-ink">
                  {tight.map((t) => t.label).join(" and ")}
                </strong>{" "}
                {tight.length === 1 ? "is" : "are"} nearly full.
                {higher ? (
                  <>
                    {" "}
                    {higher.name} raises the limits:{" "}
                    <a
                      href="#plans"
                      className="font-semibold text-ink underline"
                    >
                      compare plans
                    </a>
                    .
                  </>
                ) : (
                  " Ask the Bodhira team to raise them."
                )}
              </p>
            )}
          </div>
        </Panel>

        <Panel
          title="Billing details"
          subtitle="Shown on your receipts"
          action={
            <Link
              href="/app/settings"
              className="text-sm font-medium text-primary-dark hover:underline"
            >
              Edit
            </Link>
          }
        >
          <dl className="divide-y divide-line text-sm">
            {(
              [
                ["Institution", school?.name],
                ["Code", school?.code],
                ["Email", school?.email],
                ["Phone", school?.phone],
                ["Address", place || null],
                [
                  "Payment gateway",
                  `${ucfirst(gateway)}${configured ? "" : " (demo)"}`,
                ],
              ] as const
            ).map(([k, v]) => (
              <div
                key={k}
                className="flex items-baseline justify-between gap-4 py-2 first:pt-0 last:pb-0"
              >
                <dt className="shrink-0 text-ink-2">{k}</dt>
                <dd className={`text-right ${v ? "text-ink" : "text-ink-3"}`}>
                  {v || "Not set"}
                </dd>
              </div>
            ))}
          </dl>
        </Panel>
      </div>

      <section id="plans" className="scroll-mt-20">
        <Panel
          title="Plans"
          subtitle={`Upgrade or switch your institution's plan. Paid plans open the payment gateway; you're charged the price shown${gst > 0 ? ` plus ${gst}% GST` : ""}.`}
        >
          <PlanPicker
            plans={plans}
            current={current}
            due={due}
            expired={days !== null && days <= 0}
            expires={expires && mjY(expires)}
            contact={{
              name: school?.name,
              email: school?.email ?? undefined,
              contact: school?.phone ?? undefined,
            }}
            onChanged={reload}
          />
        </Panel>
      </section>

      <Panel
        title="Payment history"
        subtitle={
          payments.length
            ? `${plural(payments.length, "payment")} · ${paid.length} paid · ${paise(spent, 0)} in total`
            : undefined
        }
        flush
      >
        {payments.length ? (
          <div className="overflow-x-auto">
            <table className="data-table min-w-2xl">
              <thead>
                <tr>
                  <th>Receipt</th>
                  <th>Date</th>
                  <th>Plan</th>
                  <th className="num">Amount</th>
                  <th>Status</th>
                  <th>Period</th>
                  <th>Invoice</th>
                  <th>
                    <span className="sr-only">Actions</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {payments.map((p) => (
                  <tr key={p.id}>
                    <td className="font-medium text-ink">
                      #INV-{String(p.id).padStart(6, "0")}
                    </td>
                    <td className="whitespace-nowrap">{mjY(p.created_at)}</td>
                    <td>
                      {plans.find((x) => x.key === p.plan)?.name ??
                        ucfirst(p.plan)}
                      <span className="block text-xs text-ink-3">
                        {ucfirst(p.gateway)}
                      </span>
                    </td>
                    <td className="num font-medium text-ink">
                      {paise(p.amount_paise, 0)}
                    </td>
                    <td>
                      <StatusPill tone={TONES[p.status] ?? "neutral"}>
                        {ucfirst(p.status)}
                      </StatusPill>
                    </td>
                    <td className="whitespace-nowrap text-xs text-ink-3">
                      {p.period_start && p.period_end
                        ? `${mj(p.period_start)} – ${mjY(p.period_end)}`
                        : "—"}
                    </td>
                    <td>
                      {p.invoice ? (
                        <DeliveryBadges d={p.invoice} />
                      ) : (
                        <span className="text-xs text-ink-3">—</span>
                      )}
                    </td>
                    <td className="text-right">
                      {p.status === "paid" && (
                        <Link
                          href={`/app/billing/receipts/${p.id}`}
                          className="rounded-lg px-2.5 py-1 text-xs font-medium text-ink-2 ring-1 ring-line transition hover:bg-page hover:text-ink"
                        >
                          Receipt
                        </Link>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <EmptyState
            icon="🧾"
            title="No payments yet"
            hint="Receipts appear here after your first payment."
          />
        )}
      </Panel>

      {/* not in legacy (2026-12-05): the invoices issued for the institution's payments. */}
      <Panel
        title="Invoices"
        subtitle="Issued after each successful payment, and sent to the institution's email and WhatsApp."
        flush
      >
        {invoicesRes.data?.length ? (
          <div className="overflow-x-auto">
            <table className="data-table min-w-2xl">
              <thead>
                <tr>
                  <th>Invoice</th>
                  <th>Date</th>
                  <th>Plan</th>
                  <th className="num">Total</th>
                  <th>Sent</th>
                  <th>
                    <span className="sr-only">Actions</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {invoicesRes.data.map((i) => (
                  <tr key={i.id}>
                    <td className="font-mono text-xs font-medium text-ink">
                      {i.number}
                    </td>
                    <td className="whitespace-nowrap">{mjY(i.issued_at)}</td>
                    <td>
                      {i.plan_name}
                      <span className="block text-xs text-ink-3">
                        {ucfirst(i.cycle)}
                      </span>
                    </td>
                    <td className="num font-medium text-ink">
                      {paise(i.total_paise, 0)}
                    </td>
                    <td>
                      <DeliveryBadges d={i} />
                    </td>
                    <td className="text-right">
                      {i.status === "paid" && (
                        <InvoiceDownload id={i.id} number={i.number} />
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <EmptyState
            icon="🧾"
            title="No invoices yet"
            hint="An invoice appears here after each successful payment."
          />
        )}
      </Panel>
    </div>
  );
}
