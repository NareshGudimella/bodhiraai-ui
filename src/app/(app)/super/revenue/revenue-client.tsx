"use client";

import Link from "next/link";
import {
  EmptyState,
  PageHero,
  Panel,
  StatusPill,
  heroSecondary,
} from "@/components/kit";
import { ProgressBar } from "@/components/ui";
import { Donut } from "@/components/charts/Donut";
import { ProgressRing } from "@/components/charts/ProgressRing";
import { CHART_COLORS, compact } from "@/components/charts/scale";
import { usePageData } from "@/components/browser-page";
import type { superApi } from "@/lib/super-api";
import { inr } from "../format";
import { SplitBar } from "../dashboard-parts";
import { cap, plural } from "../billing/money-kit";

// 2026-11-30: loaded in the browser (not in legacy)
type Revenue = Awaited<ReturnType<typeof superApi.revenue>>;

const MONTH = (ym: string) =>
  new Date(`${ym}-01T00:00:00Z`).toLocaleDateString("en-IN", {
    month: "short",
    timeZone: "UTC",
  });

/** Stacked monthly bars (institutions + individuals), ₹. SVG with native tooltips. */
function CollectedChart({
  months,
}: {
  months: { month: string; institutions: number; individuals: number }[];
}) {
  const W = 640,
    H = 200,
    pad = { t: 10, r: 8, b: 24, l: 44 };
  const top = Math.max(1, ...months.map((m) => m.institutions + m.individuals));
  const step = 10 ** Math.floor(Math.log10(top));
  const max = Math.ceil(top / step) * step;
  const iw = W - pad.l - pad.r,
    ih = H - pad.t - pad.b;
  const slot = iw / months.length,
    bw = Math.min(28, slot * 0.6);
  const y = (v: number) => pad.t + ih - (v / max) * ih;
  return (
    <svg
      role="img"
      aria-label="Money collected per month, last 12 months"
      viewBox={`0 0 ${W} ${H}`}
      className="h-auto w-full"
    >
      {[0, 0.5, 1].map((t) => (
        <g key={t}>
          <line
            x1={pad.l}
            x2={W - pad.r}
            y1={y(max * t)}
            y2={y(max * t)}
            stroke="var(--border)"
            strokeDasharray={t ? "3 4" : undefined}
          />
          <text
            x={pad.l - 6}
            y={y(max * t) + 4}
            textAnchor="end"
            fontSize="10"
            fill="var(--text-3)"
          >
            ₹{compact(max * t)}
          </text>
        </g>
      ))}
      {months.map((m, i) => {
        const x = pad.l + i * slot + (slot - bw) / 2;
        const hi = (m.institutions / max) * ih,
          hd = (m.individuals / max) * ih;
        return (
          <g key={m.month}>
            <title>{`${MONTH(m.month)} ${m.month.slice(0, 4)}: institutions ${inr(m.institutions)}, individuals ${inr(m.individuals)}`}</title>
            {hd > 0 && (
              <rect
                x={x}
                y={y(m.institutions + m.individuals)}
                width={bw}
                height={hd}
                rx={3}
                fill="var(--success)"
              />
            )}
            {hi > 0 && (
              <rect
                x={x}
                y={y(m.institutions)}
                width={bw}
                height={hi}
                rx={3}
                fill="var(--primary-dark)"
              />
            )}
            {m.institutions + m.individuals === 0 && (
              <rect
                x={x}
                y={pad.t + ih - 2}
                width={bw}
                height={2}
                rx={1}
                fill="var(--border)"
              />
            )}
            <text
              x={x + bw / 2}
              y={H - 8}
              textAnchor="middle"
              fontSize="10"
              fill="var(--text-3)"
            >
              {MONTH(m.month)}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

/** not in legacy layout: the platform revenue view (institution plans, individual plans, collections, revenue at risk). */
export function RevenueClient() {
  const { data: r, gate } = usePageData<Revenue>(
    "/super/revenue",
    {},
    "revenue",
  );
  if (gate || !r) return gate;
  const today = Date.parse(new Date().toISOString().slice(0, 10));
  const daysFrom = (d: string) =>
    Math.floor((Date.parse(d.slice(0, 10)) - today) / 86_400_000);
  const { active, inactive, suspended } = r.by_status;
  const schools = active + inactive + suspended;
  const paying = r.by_plan
    .filter((p) => p.price > 0)
    .reduce((n, p) => n + p.count, 0);
  const color = (i: number) => CHART_COLORS[i % CHART_COLORS.length];
  const plans = r.by_plan.map((p, i) => ({ ...p, color: color(i) }));
  const share = (n: number) => (r.mrr > 0 ? Math.round((n / r.mrr) * 100) : 0);
  const totalMrr = r.mrr + r.individual_mrr;
  const healthy = r.mrr - r.lapsed_mrr;
  const healthyPct = r.mrr ? Math.round((healthy / r.mrr) * 100) : null;
  const collected = r.collected_12m.reduce(
    (n, m) => n + m.institutions + m.individuals,
    0,
  );
  const thisMonth = r.collected_12m.at(-1);
  const indivActive = r.individual.reduce((n, p) => n + p.active, 0);
  const indivTrial = r.individual.reduce((n, p) => n + p.trialing, 0);

  return (
    <div className="space-y-6">
      <PageHero
        eyebrow="Revenue & billing"
        icon="📈"
        title="Revenue"
        subtitle="Recurring revenue from institution and individual plans, what was actually collected, and the revenue at risk."
        actions={
          <>
            <Link href="/app/plans" className={heroSecondary}>
              Plans & pricing
            </Link>
            <Link href="/app/invoices" className={heroSecondary}>
              Invoices
            </Link>
            <Link href="/app/payments" className={heroSecondary}>
              Payments
            </Link>
          </>
        }
        stats={[
          {
            label: "Total MRR",
            value: inr(totalMrr),
            hint: `ARR ${inr(totalMrr * 12)}`,
          },
          {
            label: "Institutions",
            value: inr(r.mrr),
            hint: plural(paying, "paying institution"),
          },
          {
            label: "Individuals",
            value: inr(r.individual_mrr),
            hint: `${plural(indivActive, "active plan")} · est.`,
          },
          {
            label: "At risk",
            value: inr(r.lapsed_mrr + r.expiring_mrr),
            hint: r.lapsed.length ? (
              <span className="font-medium text-danger">
                {plural(r.lapsed.length, "lapsed plan")}
              </span>
            ) : r.expiring_soon.length ? (
              `${r.expiring_soon.length} expiring in 30 days`
            ) : (
              "nothing at risk"
            ),
          },
          {
            label: "Collected · 12 months",
            value: inr(collected),
            hint: thisMonth
              ? `${inr(thisMonth.institutions + thisMonth.individuals)} this month`
              : undefined,
          },
        ]}
        aside={
          healthyPct === null ? undefined : (
            <ProgressRing
              value={healthyPct}
              label="Institution MRR on current plans"
              size={76}
              color={healthyPct >= 80 ? "var(--success)" : "var(--warning)"}
            />
          )
        }
      />

      {r.lapsed.length > 0 && (
        <div
          role="alert"
          className="flex flex-wrap items-center gap-3 rounded-2xl bg-danger-light px-5 py-4 ring-1 ring-inset ring-danger/25"
        >
          <span
            aria-hidden
            className="grid size-9 shrink-0 place-items-center rounded-xl bg-card text-lg ring-1 ring-danger/25"
          >
            ⚠️
          </span>
          <p className="min-w-0 flex-1 text-sm text-ink">
            <b className="font-semibold">{inr(r.lapsed_mrr)}</b> of institution
            MRR ({r.mrr ? Math.round((r.lapsed_mrr / r.mrr) * 100) : 0}%) sits
            on{" "}
            <b className="font-semibold">{plural(r.lapsed.length, "plan")}</b>{" "}
            whose end date has passed. Renew them with Grant plan, or move them
            to Free.
          </p>
          <a
            href="#at-risk"
            className="shrink-0 rounded-lg bg-card px-3 py-1.5 text-sm font-medium text-ink ring-1 ring-line hover:bg-primary-light"
          >
            Review →
          </a>
        </div>
      )}

      <div className="grid gap-6 [&>*]:min-w-0 xl:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <Panel
          title="Collected"
          subtitle="Money received per month: institution payments and individual invoices"
          action={
            <span className="flex items-center gap-3 text-xs text-ink-2">
              <span className="inline-flex items-center gap-1.5">
                <span
                  aria-hidden
                  className="size-2.5 rounded-sm bg-primary-dark"
                />
                Institutions
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span aria-hidden className="size-2.5 rounded-sm bg-success" />
                Individuals
              </span>
            </span>
          }
        >
          <CollectedChart months={r.collected_12m} />
          <dl className="mt-3 grid grid-cols-3 gap-3 border-t border-line pt-3 text-sm">
            <div>
              <dt className="text-[11px] text-ink-3">12-month total</dt>
              <dd className="font-semibold tabular-nums text-ink">
                {inr(collected)}
              </dd>
            </div>
            <div>
              <dt className="text-[11px] text-ink-3">From institutions</dt>
              <dd className="font-semibold tabular-nums text-ink">
                {inr(r.collected_12m.reduce((n, m) => n + m.institutions, 0))}
              </dd>
            </div>
            <div>
              <dt className="text-[11px] text-ink-3">From individuals</dt>
              <dd className="font-semibold tabular-nums text-ink">
                {inr(r.collected_12m.reduce((n, m) => n + m.individuals, 0))}
              </dd>
            </div>
          </dl>
        </Panel>

        <Panel
          title="Individual plans"
          subtitle="Bodhira Direct students, by their latest plan (monthly list price)"
          flush
        >
          {r.individual.length ? (
            <ul className="divide-y divide-line">
              {r.individual.map((p) => (
                <li key={p.plan} className="flex items-center gap-3 px-5 py-3">
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium capitalize text-ink">
                      {p.name.replace(/_/g, " ")}
                    </p>
                    <p className="text-[11px] text-ink-3">
                      {p.monthly ? `${inr(p.monthly)} / month` : "No charge"}
                      {p.trialing ? ` · ${p.trialing} on trial` : ""}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-sm font-semibold tabular-nums text-ink">
                      {inr(p.active * p.monthly)}
                    </p>
                    <p className="text-[11px] text-ink-3">
                      {plural(p.active, "active student")}
                    </p>
                  </div>
                </li>
              ))}
              <li className="flex items-center justify-between bg-page/50 px-5 py-3 text-sm">
                <span className="text-ink-2">
                  {plural(indivActive, "paying student")}
                  {indivTrial ? ` · ${indivTrial} on trial` : ""}
                </span>
                <b className="tabular-nums text-ink">{inr(r.individual_mrr)}</b>
              </li>
            </ul>
          ) : (
            <EmptyState icon="🎒" title="No individual plans yet" />
          )}
        </Panel>
      </div>

      <div className="grid gap-6 [&>*]:min-w-0 xl:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <Panel
          title="Institution plans"
          subtitle="Plan mix and each plan's share of institution MRR"
          flush
        >
          <div className="grid items-center gap-6 border-b border-line p-5 [&>*]:min-w-0 md:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)]">
            <Donut
              label="Institutions by plan"
              centerLabel={schools === 1 ? "institution" : "institutions"}
              slices={plans.map((p) => ({
                label: cap(p.plan),
                value: p.count,
                color: p.color,
              }))}
              size={132}
            />
            <div className="space-y-4">
              <SplitBar
                title="Paying vs free"
                segs={[
                  { label: "Paying", value: paying, color: "var(--success)" },
                  {
                    label: "Free",
                    value: schools - paying,
                    color: "var(--text-3)",
                  },
                ]}
              />
              <SplitBar
                title="Current vs lapsed (paid plans)"
                segs={[
                  {
                    label: "Current",
                    value: paying - r.lapsed.length,
                    color: "var(--success)",
                  },
                  {
                    label: "Lapsed",
                    value: r.lapsed.length,
                    color: "var(--danger)",
                  },
                ]}
              />
              <SplitBar
                title="Institutions by status"
                segs={[
                  { label: "Active", value: active, color: "var(--success)" },
                  {
                    label: "Inactive",
                    value: inactive,
                    color: "var(--text-3)",
                  },
                  {
                    label: "Suspended",
                    value: suspended,
                    color: "var(--danger)",
                  },
                ]}
              />
            </div>
          </div>
          <div className="overflow-x-auto">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Plan</th>
                  <th className="num">Institutions</th>
                  <th className="num">Price / month</th>
                  <th className="num">MRR</th>
                  <th className="min-w-28">Share</th>
                </tr>
              </thead>
              <tbody>
                {plans.map((p) => (
                  <tr key={p.plan}>
                    <td className="font-medium">
                      <span className="inline-flex items-center gap-2">
                        <span
                          aria-hidden
                          className="size-2.5 rounded-sm"
                          style={{ background: p.color }}
                        />
                        {cap(p.plan)}
                      </span>
                    </td>
                    <td className="num">{p.count}</td>
                    <td className="num">{inr(p.price)}</td>
                    <td className="num font-semibold text-ink">
                      {inr(p.mrr_contribution)}
                    </td>
                    <td>
                      <span className="mb-1 block text-xs font-semibold tabular-nums text-ink-2">
                        {share(p.mrr_contribution)}%
                      </span>
                      <ProgressBar value={share(p.mrr_contribution)} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Panel>

        <section id="at-risk" className="scroll-mt-24">
          <Panel
            title="Revenue at risk"
            subtitle="Paid plans that have lapsed or end within 30 days"
            flush
          >
            {r.lapsed.length || r.expiring_soon.length ? (
              <ul className="divide-y divide-line">
                {r.lapsed.map((s) => {
                  const ago = -daysFrom(s.plan_expires_at);
                  return (
                    <li
                      key={`l${s.id}`}
                      className="flex items-center gap-3 px-5 py-3"
                    >
                      <div className="min-w-0 flex-1">
                        <Link
                          href={`/app/institutions/${s.slug ?? s.id}`}
                          className="block truncate text-sm font-medium text-ink hover:underline"
                        >
                          {s.name}
                        </Link>
                        <p className="text-[11px] text-ink-3">
                          {cap(s.plan)} · ended {s.plan_expires_at} ({ago}{" "}
                          {ago === 1 ? "day" : "days"} ago)
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="text-sm font-semibold tabular-nums text-ink">
                          {inr(s.mrr)}
                        </p>
                        <StatusPill tone="danger">Lapsed</StatusPill>
                      </div>
                    </li>
                  );
                })}
                {r.expiring_soon.map((s) => {
                  const left = Math.max(0, daysFrom(s.plan_expires_at));
                  return (
                    <li
                      key={`e${s.id}`}
                      className="flex items-center gap-3 px-5 py-3"
                    >
                      <div className="min-w-0 flex-1">
                        <Link
                          href={`/app/institutions/${s.slug ?? s.id}`}
                          className="block truncate text-sm font-medium text-ink hover:underline"
                        >
                          {s.name}
                        </Link>
                        <p className="text-[11px] text-ink-3">
                          {cap(s.plan)} · ends {s.plan_expires_at.slice(0, 10)}
                        </p>
                      </div>
                      <StatusPill tone={left <= 7 ? "danger" : "warning"}>
                        {left}d left
                      </StatusPill>
                    </li>
                  );
                })}
              </ul>
            ) : (
              <EmptyState
                icon="✅"
                title="Nothing at risk"
                hint="Every paid plan is current and none ends in the next 30 days."
              />
            )}
          </Panel>
        </section>
      </div>
    </div>
  );
}
