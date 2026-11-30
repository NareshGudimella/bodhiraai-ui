"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { PageSkeleton, usePageData } from "@/components/browser-page";
import { Pagination, toParams } from "@/components/list-tools";
import {
  EmptyState,
  PageHero,
  Panel,
  StatusPill,
  heroSecondary,
  rowLinkClass,
} from "@/components/kit";
import { ProgressRing } from "@/components/charts/ProgressRing";
import { mjY } from "@/lib/money";
import type { PageMeta } from "@/lib/admin-api";
import type {
  PlatformSubscription,
  SubscriptionSummary,
} from "@/lib/super-api";
import {
  InstitutionAvatar,
  daysUntil,
} from "../institutions/institution-parts";
import { ARROW } from "../institutions/list-parts";
import { useStatusCounts } from "../billing/status-counts";
import {
  Due,
  ListHead,
  StatusToolbar,
  cap,
  plural,
  statusTone,
} from "../billing/money-kit";

// 2026-11-30: loaded in the browser (not in legacy)
const BASE = "/app/subscriptions";
const STATUSES: [string, string][] = [
  ["trialing", "Trialing"],
  ["active", "Active"],
  ["past_due", "Past due"],
  ["canceled", "Canceled"],
  ["expired", "Expired"],
];
const COLS =
  "lg:grid-cols-[minmax(0,2.4fr)_minmax(0,1.3fr)_minmax(0,1.2fr)_minmax(0,1fr)_1rem]";

/** shortcut: figures from the rows shown, for an API without `meta.summary` (exact on one unfiltered page); drop once every API has it. */
function fromRows(rows: PlatformSubscription[]): SubscriptionSummary {
  const by_status: Record<string, number> = {};
  for (const r of rows) by_status[r.status] = (by_status[r.status] ?? 0) + 1;
  const left = (d: string | null) => (d ? daysUntil(d) : null);
  const n = (f: (r: PlatformSubscription) => boolean) => rows.filter(f).length;
  return {
    by_status,
    trials_ending_7d: n(
      (r) =>
        r.status === "trialing" &&
        (left(r.trial_ends_at) ?? -1) >= 0 &&
        left(r.trial_ends_at)! < 7,
    ),
    trials_over: n(
      (r) => r.status === "trialing" && (left(r.trial_ends_at) ?? 0) < 0,
    ),
    renewing_7d: n(
      (r) =>
        r.status === "active" &&
        (left(r.current_period_end) ?? -1) >= 0 &&
        left(r.current_period_end)! <= 7,
    ),
    period_ended: n(
      (r) =>
        ["active", "past_due"].includes(r.status) &&
        (left(r.current_period_end) ?? 0) < 0,
    ),
  };
}

/** A paid plan past its period end, or a trial past its end, still in that status. */
const overdue = (r: PlatformSubscription) => {
  const d =
    r.status === "trialing"
      ? r.trial_ends_at
      : ["active", "past_due"].includes(r.status)
        ? r.current_period_end
        : null;
  return d !== null && daysUntil(d) < 0;
};

/** The date that matters for the status: trial end, renewal, or when it ended. */
function Timing({ r }: { r: PlatformSubscription }) {
  if (r.status === "trialing")
    return (
      <Due
        date={r.trial_ends_at}
        ahead="Trial ends"
        behind="Trial ended"
        soon={3}
      />
    );
  if (r.status === "active" || r.status === "past_due")
    return (
      <Due date={r.current_period_end} ahead="Renews" behind="Period ended" />
    );
  return (
    <Due
      date={r.current_period_end ?? r.trial_ends_at}
      ahead="Ends"
      behind="Ended"
      quiet
    />
  );
}

/** not in legacy: subscriptions of individual students (institutions are billed under Billing). */
export function SubscriptionsClient() {
  const sp = useSearchParams();
  const params = toParams(Object.fromEntries(sp), ["status", "q", "page"]);
  const status = params.get("status") ?? "";
  const q = params.get("q") ?? "";
  const {
    data: rows,
    meta: rawMeta,
    gate,
  } = usePageData<PlatformSubscription[]>(
    "/super/subscriptions",
    Object.fromEntries(params),
    "subscriptions",
  );
  const meta = rawMeta as unknown as
    (PageMeta & { summary?: SubscriptionSummary }) | null;
  // Tab counts: the summary's, else the API's own total per status for the same search.
  const fetched = useStatusCounts(
    "/super/subscriptions",
    STATUSES.map(([s]) => s),
    q,
    !!rows && !meta?.summary,
  );
  if (gate || !rows || !meta) return gate;
  const sum = meta.summary ?? fromRows(rows);
  const counts: Record<string, number> | null = meta.summary
    ? sum.by_status
    : fetched;
  if (!counts) return <PageSkeleton />;
  const c = (s: string) => counts[s] ?? 0;
  const all =
    !meta.summary && !status
      ? meta.total
      : Object.values(counts).reduce((a, b) => a + b, 0);
  const ended = c("canceled") + c("expired");
  const attention = c("past_due") + sum.period_ended + sum.trials_over;
  const label = STATUSES.find(([s]) => s === status)?.[1].toLowerCase();

  return (
    <div className="space-y-6">
      <PageHero
        eyebrow="Billing · Individual students"
        icon="🔁"
        title="Subscriptions"
        subtitle="Every individual student's plan, trial and billing period. Institutions are billed under Payments."
        chips={q ? [{ label: `Search: “${q}”`, tone: "outline" }] : undefined}
        actions={
          <>
            <Link href="/app/invoices" className={heroSecondary}>
              Invoices
            </Link>
            <Link href="/app/individual-students" className={heroSecondary}>
              Individual students
            </Link>
          </>
        }
        stats={[
          {
            label: "Subscriptions",
            value: all.toLocaleString("en-IN"),
            hint: q ? "matching the search" : "all individual students",
          },
          {
            label: "Active",
            value: c("active").toLocaleString("en-IN"),
            hint: sum.renewing_7d ? (
              <span className="font-medium text-warning">
                {sum.renewing_7d} renew within 7 days
              </span>
            ) : (
              "paying now"
            ),
          },
          {
            label: "On trial",
            value: c("trialing").toLocaleString("en-IN"),
            hint: sum.trials_ending_7d ? (
              <span className="font-medium text-warning">
                {plural(sum.trials_ending_7d, "trial")} ending this week
              </span>
            ) : (
              "none ending this week"
            ),
          },
          {
            label: "Needs attention",
            value: (
              <span className={attention ? "text-danger" : undefined}>
                {attention.toLocaleString("en-IN")}
              </span>
            ),
            hint: attention
              ? `${c("past_due")} past due · ${sum.period_ended + sum.trials_over} overdue`
              : "all on schedule",
          },
          {
            label: "Ended",
            value: ended.toLocaleString("en-IN"),
            hint: `${c("canceled")} canceled · ${c("expired")} expired`,
          },
        ]}
        aside={
          <ProgressRing
            value={all ? (c("active") / all) * 100 : null}
            label="Active"
            size={76}
            color="var(--success)"
          />
        }
      />

      {attention > 0 && (
        <div
          role="status"
          className="flex flex-wrap items-center gap-3 rounded-2xl bg-warning-light px-5 py-4 ring-1 ring-inset ring-warning/25"
        >
          <span
            aria-hidden
            className="grid size-9 shrink-0 place-items-center rounded-xl bg-card text-lg ring-1 ring-warning/25"
          >
            ⏰
          </span>
          <p className="min-w-0 flex-1 text-sm text-ink">
            {[
              sum.period_ended && (
                <>
                  <b className="font-semibold">
                    {plural(sum.period_ended, "paid plan")}
                  </b>{" "}
                  past the period end without a renewal
                </>
              ),
              sum.trials_over && (
                <>
                  <b className="font-semibold">
                    {plural(sum.trials_over, "trial")}
                  </b>{" "}
                  over but still marked trialing
                </>
              ),
              c("past_due") && (
                <>
                  <b className="font-semibold">{c("past_due")}</b> past due
                </>
              ),
            ]
              .filter(Boolean)
              .map((t, i, a) => (
                <span key={i}>
                  {t}
                  {i < a.length - 1 ? "; " : "."}
                </span>
              ))}{" "}
            These students may still have access they haven&apos;t paid for.
          </p>
          {c("past_due") > 0 && status !== "past_due" && (
            <Link
              href={`${BASE}?status=past_due`}
              className="shrink-0 rounded-lg bg-card px-3 py-1.5 text-sm font-medium text-ink ring-1 ring-line hover:bg-primary-light"
            >
              Show past due →
            </Link>
          )}
        </div>
      )}

      <StatusToolbar
        base={BASE}
        statuses={STATUSES}
        status={status}
        q={q}
        counts={counts}
        all={all}
        placeholder="Student name or email"
        shown={
          <>
            <b className="font-semibold tabular-nums text-ink">
              {meta.total.toLocaleString("en-IN")}
            </b>{" "}
            {label ? `${label} ` : ""}
            {meta.total === 1 ? "subscription" : "subscriptions"}
            {meta.last_page > 1
              ? ` · page ${meta.current_page} of ${meta.last_page}`
              : ""}
          </>
        }
      />

      <Panel flush>
        {rows.length ? (
          <>
            <ListHead
              cols={COLS}
              labels={[["Student"], ["Plan"], ["Status"], ["Key date"], [""]]}
            />
            <ul className="divide-y divide-line">
              {rows.map((r) => (
                <li
                  key={r.id}
                  className={`group relative grid grid-cols-2 items-center gap-x-6 gap-y-3 px-5 py-4 transition hover:bg-primary-light/40 lg:grid ${COLS}`}
                >
                  <div className="col-span-2 flex min-w-0 items-center gap-3 pr-6 lg:col-span-1 lg:pr-0">
                    <InstitutionAvatar name={r.student.name} />
                    <div className="min-w-0">
                      <Link
                        href={`/app/individual-students/${r.student.id}?name=${encodeURIComponent(r.student.name)}`}
                        className={`${rowLinkClass} block truncate`}
                      >
                        {r.student.name}
                      </Link>
                      <p className="truncate text-xs text-ink-2">
                        {r.student.email ?? (
                          <span className="text-ink-3">No email</span>
                        )}
                      </p>
                      <p className="text-[11px] text-ink-3">
                        Started {mjY(r.created_at)}
                      </p>
                    </div>
                  </div>
                  <div className="min-w-0">
                    <p className="text-[11px] text-ink-3 lg:hidden">Plan</p>
                    <p className="truncate text-sm font-medium text-ink">
                      {r.plan === "trial" ? "Free trial" : cap(r.plan)}
                    </p>
                  </div>
                  <div className="min-w-0">
                    <StatusPill tone={statusTone(r.status)}>
                      {cap(r.status)}
                    </StatusPill>
                    {overdue(r) && (
                      <p className="mt-1 text-[11px] font-medium text-danger">
                        {r.status === "trialing"
                          ? "Trial over, not converted"
                          : "Not renewed"}
                      </p>
                    )}
                  </div>
                  <div className="col-span-2 min-w-0 lg:col-span-1">
                    <Timing r={r} />
                  </div>
                  <span className="absolute right-4 top-4 lg:static">
                    {ARROW}
                  </span>
                </li>
              ))}
            </ul>
          </>
        ) : q || status ? (
          <EmptyState
            icon="🔍"
            title={`No ${label ?? ""} subscriptions${q ? ` match “${q}”` : ""}`.replace(
              "  ",
              " ",
            )}
            hint="Try another status or search."
            action={
              <Link
                href={BASE}
                className="text-sm font-medium text-brand hover:underline"
              >
                Show all subscriptions
              </Link>
            }
          />
        ) : (
          <EmptyState
            icon="🔁"
            title="No subscriptions yet"
            hint="A subscription starts when an individual student signs up or is added with the trial."
            action={
              <Link href="/app/individual-students" className={heroSecondary}>
                Individual students
              </Link>
            }
          />
        )}
      </Panel>
      {meta.last_page > 1 && (
        <Pagination
          base={BASE}
          params={params}
          page={meta.current_page}
          lastPage={meta.last_page}
          perPage={meta.per_page}
          total={meta.total}
        />
      )}
    </div>
  );
}
