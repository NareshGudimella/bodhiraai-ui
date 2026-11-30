"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { usePageData } from "@/components/browser-page";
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
import type { PageMeta } from "@/lib/admin-api";
import type { Payment, PaymentSummary } from "@/lib/billing-api";
import { mj, mjY, paise } from "@/lib/money";
import {
  InstitutionAvatar,
  PlanBadge,
  ago,
} from "../institutions/institution-parts";
import { ARROW } from "../institutions/list-parts";
import {
  Due,
  ListHead,
  StatusToolbar,
  cap,
  plural,
  statusTone,
} from "./money-kit";

// 2026-11-30: loaded in the browser (not in legacy)
const BASE = "/app/payments";
const STATUSES: [string, string][] = [
  ["paid", "Paid"],
  ["pending", "Pending"],
  ["failed", "Failed"],
  ["refunded", "Refunded"],
];
const COLS =
  "lg:grid-cols-[minmax(0,2.2fr)_minmax(0,1.1fr)_minmax(0,1fr)_minmax(0,1.4fr)_minmax(0,1fr)_1rem]";
const gatewayLabel = (g: string) => (g === "manual" ? "Manual grant" : cap(g));

/** shortcut: figures from the rows shown, for an API without `meta.summary` (exact on one unfiltered page); drop once every API has it. */
function fromRows(rows: Payment[]): PaymentSummary {
  const add = (m: PaymentSummary["by_status"], k: string, p: Payment) => {
    const b = (m[k] ??= { count: 0, amount_paise: 0 });
    b.count++;
    b.amount_paise += p.amount_paise;
  };
  const s: PaymentSummary = {
    by_status: {},
    by_gateway: {},
    schools: new Set(rows.map((p) => p.school_id)).size,
  };
  for (const p of rows) {
    add(s.by_status, p.status, p);
    add(s.by_gateway, p.gateway, p);
  }
  return s;
}

/** Legacy BillingController::superIndex (`billing.platform`). */
export function BillingClient() {
  const sp = useSearchParams();
  const params = toParams(Object.fromEntries(sp), ["status", "page"]);
  const status = params.get("status") ?? "";
  const {
    data: payments,
    meta: rawMeta,
    gate,
  } = usePageData<Payment[]>(
    "/super/billing",
    Object.fromEntries(params),
    "payments",
  );
  if (gate || !payments || !rawMeta) return gate;
  const meta = rawMeta as unknown as PageMeta & { summary?: PaymentSummary };
  const sum = meta.summary ?? fromRows(payments);
  // Exact unless an older API sent no summary and the rows are one page of several.
  const exact = !!meta.summary || meta.last_page <= 1;
  const scope = exact ? "" : " · this page";
  const b = (s: string) => sum.by_status[s] ?? { count: 0, amount_paise: 0 };
  const counts = Object.fromEntries(
    Object.entries(sum.by_status).map(([k, v]) => [k, v.count]),
  );
  const all = Object.values(counts).reduce((a, n) => a + n, 0);
  const settled = b("paid").count + b("failed").count;
  const gateways = Object.entries(sum.by_gateway).sort(
    (x, y) => y[1].amount_paise - x[1].amount_paise,
  );
  const gatewayTotal = gateways.reduce((n, [, g]) => n + g.amount_paise, 0);
  const label = STATUSES.find(([s]) => s === status)?.[1].toLowerCase();

  return (
    <div className="space-y-6">
      <PageHero
        eyebrow="Billing · Institutions"
        icon="💳"
        title="Payments"
        subtitle="All payments across all institutions: gateway checkouts and manual grants, with the period each one covers."
        actions={
          <>
            <Link href="/app/institutions" className={heroSecondary}>
              Institutions
            </Link>
            <Link href="/app/revenue" className={heroSecondary}>
              Revenue
            </Link>
          </>
        }
        stats={[
          {
            label: "Payments",
            value: all.toLocaleString("en-IN"),
            hint: `from ${plural(sum.schools, "institution")}${scope}`,
          },
          {
            label: `Collected${scope}`,
            value: paise(b("paid").amount_paise, 0),
            hint: b("paid").count
              ? plural(b("paid").count, "paid payment")
              : "nothing collected yet",
          },
          {
            label: `Pending${scope}`,
            value: (
              <span className={b("pending").count ? "text-warning" : undefined}>
                {paise(b("pending").amount_paise, 0)}
              </span>
            ),
            hint: b("pending").count
              ? `${plural(b("pending").count, "payment")} in progress`
              : "nothing pending",
          },
          {
            label: `Failed${scope}`,
            value: (
              <span className={b("failed").count ? "text-danger" : undefined}>
                {paise(b("failed").amount_paise, 0)}
              </span>
            ),
            hint: b("failed").count
              ? plural(b("failed").count, "failed payment")
              : "no failed payments",
          },
          {
            label: `Manual grants${scope}`,
            value: (sum.by_gateway.manual?.count ?? 0).toLocaleString("en-IN"),
            hint: sum.by_gateway.manual
              ? `${paise(sum.by_gateway.manual.amount_paise, 0)} recorded`
              : "none granted",
          },
        ]}
        aside={
          <ProgressRing
            value={settled ? (b("paid").count / settled) * 100 : null}
            label="Success rate"
            size={76}
            color="var(--success)"
          />
        }
      />

      <StatusToolbar
        base={BASE}
        statuses={STATUSES}
        status={status}
        q=""
        counts={counts}
        all={all}
        shown={
          <>
            <b className="font-semibold tabular-nums text-ink">
              {meta.total.toLocaleString("en-IN")}
            </b>{" "}
            {label ? `${label} ` : ""}
            {meta.total === 1 ? "payment" : "payments"}, newest first
            {meta.last_page > 1
              ? ` · page ${meta.current_page} of ${meta.last_page}`
              : ""}
          </>
        }
      />

      <Panel flush>
        {payments.length ? (
          <>
            <ListHead
              cols={COLS}
              labels={[
                ["Institution"],
                ["Amount", "text-right"],
                ["Status"],
                ["Period"],
                ["Received"],
                [""],
              ]}
            />
            <ul className="divide-y divide-line">
              {payments.map((p) => (
                <li
                  key={p.id}
                  className={`group relative grid grid-cols-2 items-center gap-x-6 gap-y-3 px-5 py-4 transition hover:bg-primary-light/40 lg:grid ${COLS}`}
                >
                  <div className="col-span-2 flex min-w-0 items-center gap-3 pr-6 lg:col-span-1 lg:pr-0">
                    <InstitutionAvatar name={p.school?.name ?? "?"} />
                    <div className="min-w-0">
                      {p.school ? (
                        <Link
                          href={`/app/institutions/${p.school.slug ?? p.school.id}`}
                          className={`${rowLinkClass} block truncate`}
                        >
                          {p.school.name}
                        </Link>
                      ) : (
                        <p className="font-medium text-ink-3">
                          Deleted institution
                        </p>
                      )}
                      <p className="mt-0.5 flex items-center gap-1.5">
                        <PlanBadge plan={p.plan} />
                        <span className="text-[11px] text-ink-3">
                          via {gatewayLabel(p.gateway)}
                        </span>
                      </p>
                    </div>
                  </div>
                  <p className="text-base font-semibold tabular-nums text-ink lg:text-right lg:text-sm">
                    {paise(p.amount_paise)}
                  </p>
                  <div className="min-w-0 justify-self-end lg:justify-self-start">
                    <StatusPill tone={statusTone(p.status)}>
                      {cap(p.status)}
                    </StatusPill>
                  </div>
                  <div className="min-w-0">
                    {p.period_end ? (
                      <>
                        <Due
                          date={p.period_end}
                          ahead="Covers until"
                          behind="Covered until"
                          soon={30}
                          quiet={p.status !== "paid"}
                        />
                        {p.period_start && (
                          <span className="block text-[11px] text-ink-3">
                            from {mj(p.period_start)}
                          </span>
                        )}
                      </>
                    ) : (
                      <span className="text-sm text-ink-3">No period</span>
                    )}
                  </div>
                  <div className="min-w-0 text-right lg:text-left">
                    <p className="text-sm tabular-nums text-ink">
                      {mjY(p.created_at)}
                    </p>
                    <p className="text-[11px] text-ink-3">
                      {ago(p.created_at)}
                    </p>
                  </div>
                  <span className="absolute right-4 top-4 lg:static">
                    {p.school ? ARROW : null}
                  </span>
                </li>
              ))}
            </ul>
          </>
        ) : status ? (
          <EmptyState
            icon="🔍"
            title={`No ${label} payments`}
            hint="Try another status."
            action={
              <Link
                href={BASE}
                className="text-sm font-medium text-brand hover:underline"
              >
                Show all payments
              </Link>
            }
          />
        ) : (
          <EmptyState
            icon="💳"
            title="No payments yet"
            hint="Gateway checkouts by institution admins and manual grants appear here."
            action={
              <Link href="/app/institutions" className={heroSecondary}>
                Open institutions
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

      <div className="grid gap-6 [&>*]:min-w-0 lg:grid-cols-2">
        <Panel
          title="By gateway"
          subtitle={`Payments and amounts per channel, every status${scope}`}
          flush
        >
          {gateways.length ? (
            <ul className="divide-y divide-line">
              {gateways.map(([g, v]) => {
                const pct = gatewayTotal
                  ? (v.amount_paise / gatewayTotal) * 100
                  : 0;
                return (
                  <li key={g} className="px-5 py-3">
                    <div className="flex items-baseline justify-between gap-3">
                      <span className="text-sm font-medium text-ink">
                        {gatewayLabel(g)}
                      </span>
                      <span className="text-sm font-semibold tabular-nums text-ink">
                        {paise(v.amount_paise, 0)}
                      </span>
                    </div>
                    <div className="mt-1.5 flex items-center gap-3">
                      <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-primary-light">
                        <div
                          className="h-full rounded-full bg-primary-dark"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                      <span className="w-24 text-right text-[11px] text-ink-3">
                        {plural(v.count, "payment")}
                      </span>
                    </div>
                  </li>
                );
              })}
            </ul>
          ) : (
            <EmptyState icon="🏦" title="No gateway activity yet" />
          )}
        </Panel>

        <Panel
          title="Manual grant"
          subtitle="Offline wire transfers or comp plans"
        >
          <ol className="space-y-3 text-sm text-ink-2">
            {[
              <>
                Open the school from{" "}
                <Link
                  href="/app/institutions"
                  className="font-semibold text-ink underline hover:text-brand-lift"
                >
                  Institutions
                </Link>
                .
              </>,
              <>
                Choose <b className="font-semibold text-ink">Grant plan</b>:
                pick the plan, the number of days and the amount received.
              </>,
              <>
                The grant is recorded here as a paid{" "}
                <b className="font-semibold text-ink">Manual grant</b> covering
                that period.
              </>,
            ].map((t, i) => (
              <li key={i} className="flex gap-3">
                <span
                  aria-hidden
                  className="grid size-6 shrink-0 place-items-center rounded-full bg-primary-light text-xs font-semibold text-ink-2 ring-1 ring-line"
                >
                  {i + 1}
                </span>
                <span className="pt-0.5">{t}</span>
              </li>
            ))}
          </ol>
        </Panel>
      </div>
    </div>
  );
}
