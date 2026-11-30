"use client";

import Link from "next/link";
import { Empty, Pill, buttonClass } from "@/components/ui";
import { AreaChart } from "@/components/charts/AreaChart";
import { BarChart } from "@/components/charts/BarChart";
import { Donut } from "@/components/charts/Donut";
import { ProgressRing } from "@/components/charts/ProgressRing";
import { CHART_COLORS } from "@/components/charts/scale";
import type { SuperHome } from "@/lib/super-api";
import { usePageData, useRoleGate } from "@/components/browser-page";

import { inr, tone } from "./format";
import { ROLE_LABELS, SUPER_ONLY, type Role } from "@/lib/roles";
import { mj } from "@/lib/money";
import {
  Kpi,
  Meter,
  Panel,
  SplitBar,
  actionClass,
  ago,
} from "./dashboard-parts";

const [GOLD, BLUE, GREEN, PLUM, GREY] = CHART_COLORS;
const MONTHS = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];
const PLAN_ORDER = ["free", "starter", "pro", "enterprise"];
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const roleName = (r: string) => ROLE_LABELS[r as Role] ?? r;
const href = (s: { slug?: string | null; id: number }) =>
  `/app/institutions/${s.slug ?? s.id}`;

/** 2026-11-30: loaded in the browser (not in legacy). */
export function SuperHomeClient() {
  const { user: me, ok } = useRoleGate(SUPER_ONLY);
  const { data, gate } = usePageData<SuperHome>(
    ok ? "/super/home" : null,
    {},
    "the dashboard",
  );
  if (!ok || gate || !data) return gate;
  const {
    platform: p,
    top_schools,
    trends,
    breakdowns: b,
    revenue,
    engagement: e,
    attention,
    recent,
  } = data;

  const now = new Date();
  const hour =
    Number(
      new Intl.DateTimeFormat("en-IN", {
        hour: "numeric",
        hour12: false,
        timeZone: "Asia/Kolkata",
      }).format(now),
    ) % 24;
  const greeting =
    hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";
  const today = new Intl.DateTimeFormat("en-IN", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "Asia/Kolkata",
  }).format(now);

  const days = trends.series_30d;
  const col = (k: "users" | "attempts" | "lessons" | "ai_messages") =>
    days.map((d) => d[k]);
  const labels = days.map((d) => {
    const [, m, dd] = d.date.split("-");
    return `${MONTHS[Number(m) - 1]} ${Number(dd)}`;
  });
  const monthLabel = (ym: string) => MONTHS[Number(ym.slice(5)) - 1];

  const byRole = b.users_by_role;
  const sum = (...k: string[]) => k.reduce((n, r) => n + (byRole[r] ?? 0), 0);
  const roleSlices = [
    { label: "Students", value: sum("student"), color: GOLD },
    { label: "Teachers", value: sum("teacher"), color: BLUE },
    { label: "Parents", value: sum("parent"), color: GREEN },
    { label: "Admins", value: sum("admin", "branch_manager"), color: PLUM },
    {
      label: "Staff",
      value: sum(
        "super_admin",
        "content_manager",
        "cms_manager",
        "sales",
        "accounts",
        "seo",
      ),
      color: GREY,
    },
  ];
  const planSlices = [
    ...PLAN_ORDER,
    ...Object.keys(b.institutions_by_plan).filter(
      (k) => !PLAN_ORDER.includes(k),
    ),
  ].map((k, i) => ({
    label: cap(k),
    value: b.institutions_by_plan[k] ?? 0,
    color: CHART_COLORS[i % CHART_COLORS.length],
  }));
  const inactiveSchools = Object.entries(b.institutions_by_status)
    .filter(([k]) => k !== "active")
    .reduce((n, [, v]) => n + v, 0);

  const st = b.users_by_status;
  const subs = revenue.individual_subscriptions;
  const months = revenue.months;
  const lastMonth = months[months.length - 1];
  const revenue6 = months.reduce((n, m) => n + m.collected, 0);
  const invoiced6 = months.reduce((n, m) => n + m.invoiced, 0);
  const aiAvg =
    e.ai_daily_limit_per_user > 0
      ? Math.min(
          100,
          Math.round((e.ai_tokens_today / e.ai_daily_limit_per_user) * 100),
        )
      : 0;
  const maxUsers = Math.max(1, ...top_schools.map((s) => s.users_count));

  const needs =
    attention.expiring_plans.length +
    attention.seat_pressure.length +
    attention.pending_approvals.count;

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-x-6 gap-y-4">
        <div className="min-w-0">
          <p className="text-xs font-medium uppercase tracking-wider text-ink-3">
            {today}
          </p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight text-ink sm:text-3xl">
            {greeting}, {me!.name.split(" ")[0]}
          </h1>
          <p className="mt-1 text-sm text-ink-2">
            {p.schools_active} of {p.schools_total} institutions active
            {needs > 0 ? (
              <>
                {" "}
                ·{" "}
                <a
                  href="#attention"
                  className="font-medium text-warning underline-offset-2 hover:underline"
                >
                  {needs} {needs === 1 ? "item needs" : "items need"} attention
                </a>
              </>
            ) : (
              " · nothing needs attention"
            )}
          </p>
        </div>
        <nav aria-label="Quick actions" className="flex flex-wrap gap-2">
          <Link
            href="/app/institutions/new"
            className={`${buttonClass} gap-1.5`}
          >
            <span aria-hidden>＋</span> New institution
          </Link>
          <Link href="/app/individual-students/new" className={actionClass}>
            Add individual student
          </Link>
          <Link href="/app/staff" className={actionClass}>
            Staff
          </Link>
          <Link href="/app/plans" className={actionClass}>
            Plans
          </Link>
        </nav>
      </header>

      <div className="grid grid-cols-1 gap-4 [&>*]:min-w-0 md:grid-cols-2 lg:grid-cols-12">
        {/* KPIs */}
        <section
          aria-label="Key metrics"
          className="grid grid-cols-1 gap-4 [&>*]:min-w-0 sm:grid-cols-2 md:col-span-2 lg:col-span-12 xl:grid-cols-4"
        >
          <Kpi
            label="Total users"
            value={p.users_total.toLocaleString("en-IN")}
            delta={trends.totals.users}
            spark={{
              values: col("users"),
              label: "New users per day, last 30 days",
            }}
            hint={`${trends.totals.users.current} new in 30 days`}
            color={GOLD}
          />
          <Kpi
            label="Monthly recurring revenue"
            value={inr(p.mrr)}
            spark={{
              values: months.map((m) => m.invoiced),
              label: "Invoiced revenue per month, last 6 months",
            }}
            hint={`ARR projection ${inr(p.arr_projection)}`}
            color={GREEN}
          />
          <Kpi
            label="AI messages"
            value={p.ai_messages.toLocaleString("en-IN")}
            delta={trends.totals.ai_messages}
            spark={{
              values: col("ai_messages"),
              label: "AI messages per day, last 30 days",
            }}
            hint={`${p.ai_sessions} sessions in total`}
            color={BLUE}
          />
          <Kpi
            label="Lesson views"
            value={p.lesson_views.toLocaleString("en-IN")}
            delta={trends.totals.lessons}
            spark={{
              values: col("lessons"),
              label: "Lessons viewed per day, last 30 days",
            }}
            hint={`${trends.totals.attempts.current} test attempts in 30 days`}
            color={PLUM}
          />
        </section>

        {/* Growth + attention */}
        <Panel
          title="Platform activity"
          subtitle="Last 30 days, by day"
          className="md:col-span-2 lg:col-span-8"
        >
          <AreaChart
            label="Platform activity over the last 30 days"
            labels={labels}
            defaultActive={["users", "lessons"]}
            series={[
              {
                key: "users",
                label: "New users",
                color: GOLD,
                values: col("users"),
              },
              {
                key: "attempts",
                label: "Test attempts",
                color: BLUE,
                values: col("attempts"),
              },
              {
                key: "lessons",
                label: "Lesson views",
                color: GREEN,
                values: col("lessons"),
              },
              {
                key: "ai_messages",
                label: "AI messages",
                color: PLUM,
                values: col("ai_messages"),
              },
            ]}
          />
        </Panel>

        <Panel
          title="Needs attention"
          subtitle={
            needs
              ? `${needs} open ${needs === 1 ? "item" : "items"}`
              : "All clear"
          }
          className="md:col-span-2 lg:col-span-4"
        >
          <div id="attention" className="-mt-2 scroll-mt-20 space-y-4 text-sm">
            {needs === 0 && (
              <Empty>
                Nothing to review. No plans expiring, no seat pressure, no
                pending approvals.
              </Empty>
            )}
            {attention.expiring_plans.length > 0 && (
              <section aria-label="Plans expiring">
                <h3 className="mb-1.5 text-xs font-semibold uppercase tracking-wider text-ink-3">
                  Plan expiry
                </h3>
                <ul className="divide-y divide-line">
                  {attention.expiring_plans.map((s) => (
                    <li key={s.id}>
                      <Link
                        href={href(s)}
                        className="-mx-2 flex items-center justify-between gap-3 rounded-lg px-2 py-2 hover:bg-primary-light"
                      >
                        <span className="min-w-0">
                          <span className="block truncate font-medium text-ink">
                            {s.name}
                          </span>
                          <span className="text-xs capitalize text-ink-3">
                            {s.plan} · {mj(s.plan_expires_at)}
                          </span>
                        </span>
                        <Pill tone={s.days_left < 0 ? "danger" : "warning"}>
                          {s.days_left < 0
                            ? `Expired ${-s.days_left}d ago`
                            : s.days_left === 0
                              ? "Today"
                              : `${s.days_left}d left`}
                        </Pill>
                      </Link>
                    </li>
                  ))}
                </ul>
              </section>
            )}
            {attention.seat_pressure.length > 0 && (
              <section aria-label="Seat pressure">
                <h3 className="mb-1.5 text-xs font-semibold uppercase tracking-wider text-ink-3">
                  Seats nearly full
                </h3>
                <ul className="space-y-2.5">
                  {attention.seat_pressure.map((s) => (
                    <li key={`${s.id}-${s.seat}`}>
                      <Link
                        href={href(s)}
                        className="-mx-2 block rounded-lg px-2 py-1.5 hover:bg-primary-light"
                      >
                        <span className="mb-1 flex justify-between gap-2">
                          <span className="truncate font-medium text-ink">
                            {s.name}
                          </span>
                          <span className="text-xs tabular-nums text-ink-2">
                            {s.used}/{s.max} {s.seat}
                          </span>
                        </span>
                        <Meter
                          label={`${s.name} ${s.seat}`}
                          value={s.used}
                          max={s.max}
                        />
                      </Link>
                    </li>
                  ))}
                </ul>
              </section>
            )}
            {attention.pending_approvals.count > 0 && (
              <section aria-label="Pending approvals">
                <h3 className="mb-1.5 flex items-center justify-between text-xs font-semibold uppercase tracking-wider text-ink-3">
                  <span>Pending approvals</span>
                  <Pill tone="warning">
                    {attention.pending_approvals.count} on hold
                  </Pill>
                </h3>
                <ul className="divide-y divide-line">
                  {attention.pending_approvals.items.map((u) => (
                    <li key={u.id}>
                      <Link
                        href={`/app/users?role=${encodeURIComponent(u.role)}&q=${encodeURIComponent(u.name)}`}
                        className="-mx-2 flex items-center justify-between gap-3 rounded-lg px-2 py-2 hover:bg-primary-light"
                      >
                        <span className="min-w-0">
                          <span className="block truncate font-medium text-ink">
                            {u.name}
                          </span>
                          <span className="text-xs text-ink-3">
                            {roleName(u.role)}
                            {u.school ? ` · ${u.school}` : ""}
                          </span>
                        </span>
                        <span className="shrink-0 text-xs text-ink-3">
                          {ago(u.created_at)}
                        </span>
                      </Link>
                    </li>
                  ))}
                </ul>
              </section>
            )}
          </div>
        </Panel>

        {/* Breakdowns */}
        <Panel
          title="Users by role"
          subtitle={`${p.users_total.toLocaleString("en-IN")} accounts`}
          className="lg:col-span-4"
        >
          <Donut
            label="Users by role"
            centerLabel="users"
            slices={roleSlices}
          />
        </Panel>
        <Panel
          title="Institutions by plan"
          subtitle={
            inactiveSchools ? `${inactiveSchools} not active` : "All active"
          }
          className="lg:col-span-4"
        >
          <Donut
            label="Institutions by plan"
            centerLabel="institutions"
            slices={planSlices}
          />
        </Panel>
        <Panel
          title="Accounts and subscriptions"
          subtitle="Who the platform serves"
          className="md:col-span-2 lg:col-span-4"
        >
          <div className="space-y-5">
            <SplitBar
              title="Students"
              segs={[
                {
                  label: "Individual (Direct)",
                  value: b.students.direct,
                  color: GOLD,
                },
                {
                  label: "Institutions",
                  value: b.students.institution,
                  color: BLUE,
                },
              ]}
            />
            <SplitBar
              title="Account status"
              segs={[
                { label: "Active", value: st.active ?? 0, color: GREEN },
                { label: "On hold", value: st.on_hold ?? 0, color: GOLD },
                {
                  label: "Blocked / other",
                  value: Object.entries(st)
                    .filter(([k]) => k !== "active" && k !== "on_hold")
                    .reduce((n, [, v]) => n + v, 0),
                  color: "var(--danger)",
                },
              ]}
            />
            <SplitBar
              title="Individual subscriptions"
              segs={[
                { label: "Paid", value: subs.paid, color: GREEN },
                { label: "Trial", value: subs.trialing, color: GOLD },
                { label: "Other", value: subs.other, color: GREY },
              ]}
            />
            <dl className="grid grid-cols-4 gap-2 border-t border-line pt-4 text-center">
              {[
                ["Students", p.students],
                ["Teachers", p.teachers],
                ["Parents", p.parents],
                ["Classes", p.classes],
              ].map(([k, v]) => (
                <div key={k}>
                  <dd className="text-lg font-semibold tabular-nums text-ink">
                    {Number(v).toLocaleString("en-IN")}
                  </dd>
                  <dt className="text-[11px] text-ink-3">{k}</dt>
                </div>
              ))}
            </dl>
          </div>
        </Panel>

        {/* Revenue + engagement */}
        <Panel
          title="Revenue, last 6 months"
          subtitle={`${inr(revenue6)} collected · ${inr(invoiced6)} invoiced (incl. tax)`}
          className="md:col-span-2 lg:col-span-6"
        >
          <BarChart
            label="Collected revenue per month in rupees, last 6 months"
            prefix="₹"
            color={GREEN}
            bars={months.map((m) => ({
              label: monthLabel(m.month),
              value: m.collected || m.invoiced,
              note: m.collected
                ? `${m.invoices} paid invoices`
                : m.invoiced
                  ? "from invoices; no gateway payment recorded"
                  : undefined,
            }))}
          />
          <p className="mt-2 text-xs text-ink-3">
            Bars show gateway payments; a month with only paid invoices shows
            the invoiced total.
            {lastMonth && (
              <>
                {" "}
                This month:{" "}
                <span className="font-medium text-ink">
                  {inr(lastMonth.collected || lastMonth.invoiced)}
                </span>
                .
              </>
            )}
          </p>
        </Panel>
        <Panel
          title="Learning engagement"
          subtitle="Last 30 days, platform wide"
          className="md:col-span-2 lg:col-span-6"
        >
          <div className="grid grid-cols-3 gap-3">
            <ProgressRing
              label="Test average"
              caption={`${e.quiz_attempts_30d} attempts`}
              value={e.quiz_avg_percent_30d}
              color={BLUE}
            />
            <ProgressRing
              label="Attendance"
              caption="present or late"
              value={e.attendance_percent_30d}
              color={GREEN}
            />
            <ProgressRing
              label="AI budget used"
              caption="avg per user today"
              value={aiAvg}
              color={GOLD}
            />
          </div>
          <div className="mt-5 space-y-3 border-t border-line pt-4">
            <Meter
              label={`AI tokens today (limit ${e.ai_daily_limit_per_user.toLocaleString("en-IN")} per user)`}
              value={e.ai_tokens_today}
              max={Math.max(e.ai_tokens_today, e.ai_daily_limit_per_user)}
            />
            <p className="text-xs text-ink-3">
              {e.ai_messages_today} AI messages today.{" "}
              <Link
                href="/app/ai-usage"
                className="font-medium text-ink underline-offset-2 hover:underline"
              >
                AI usage details
              </Link>
            </p>
          </div>
        </Panel>

        {/* Tables and feeds */}
        <Panel
          title="Largest institutions"
          subtitle="By number of users"
          className="md:col-span-2 lg:col-span-8"
          action={
            <Link
              href="/app/institutions"
              className="shrink-0 text-xs font-medium text-ink-2 hover:text-ink hover:underline"
            >
              View all
            </Link>
          }
        >
          {top_schools.length ? (
            <div className="-mx-5 overflow-x-auto">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Institution</th>
                    <th>Plan</th>
                    <th className="w-1/3">Users</th>
                    <th className="num">Classes</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {top_schools.map((s) => (
                    <tr key={s.id}>
                      <td>
                        <Link
                          href={href(s)}
                          className="font-medium text-ink hover:underline"
                        >
                          {s.name}
                        </Link>
                        <span className="block text-xs text-ink-3">
                          {s.code}
                        </span>
                      </td>
                      <td className="capitalize">{s.plan}</td>
                      <td>
                        <div className="flex items-center gap-3">
                          <div
                            className="h-2 min-w-16 flex-1 overflow-hidden rounded-full bg-line/60"
                            aria-hidden
                          >
                            <div
                              className="h-full rounded-full bg-primary"
                              style={{
                                width: `${Math.max(3, (s.users_count / maxUsers) * 100)}%`,
                              }}
                            />
                          </div>
                          <span className="w-10 text-right tabular-nums">
                            {s.users_count}
                          </span>
                        </div>
                      </td>
                      <td className="num">{s.classes_count}</td>
                      <td>
                        <Pill tone={tone(s.status)}>{s.status}</Pill>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <Empty>
              No institutions yet. Create the first one to see it here.
            </Empty>
          )}
        </Panel>

        <Panel
          title="Recent activity"
          subtitle="Newest first"
          className="md:col-span-2 lg:col-span-4"
        >
          <div className="space-y-4 text-sm">
            <Link
              href="/app/enquiries"
              className="flex items-center justify-between gap-3 rounded-lg bg-primary-light px-3 py-2.5 ring-1 ring-line hover:ring-primary"
            >
              <span>
                <span className="block text-xs text-ink-2">
                  New leads, last 7 days
                </span>
                <span className="text-xs text-ink-3">
                  {recent.leads_7d.demo_requests} demo requests ·{" "}
                  {recent.leads_7d.contacts} contacts
                </span>
              </span>
              <span className="text-2xl font-semibold tabular-nums text-ink">
                {recent.leads_7d.total}
              </span>
            </Link>
            <section aria-label="Latest institutions">
              <h3 className="mb-1 text-xs font-semibold uppercase tracking-wider text-ink-3">
                Institutions
              </h3>
              {recent.institutions.length ? (
                <ul className="divide-y divide-line">
                  {recent.institutions.map((s) => (
                    <li
                      key={s.id}
                      className="flex items-center justify-between gap-3 py-1.5"
                    >
                      <Link
                        href={href(s)}
                        className="min-w-0 truncate font-medium text-ink hover:underline"
                      >
                        {s.name}
                      </Link>
                      <span className="shrink-0 text-xs text-ink-3">
                        <span className="capitalize">{s.plan}</span> ·{" "}
                        {ago(s.created_at)}
                      </span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-ink-3">None yet.</p>
              )}
            </section>
            <section aria-label="Latest sign-ups">
              <h3 className="mb-1 text-xs font-semibold uppercase tracking-wider text-ink-3">
                Sign-ups
              </h3>
              {recent.signups.length ? (
                <ul className="divide-y divide-line">
                  {recent.signups.map((u) => (
                    <li
                      key={u.id}
                      className="flex items-center justify-between gap-3 py-1.5"
                    >
                      <span className="min-w-0 truncate text-ink">
                        {u.name}
                      </span>
                      <span className="shrink-0 text-xs text-ink-3">
                        {roleName(u.role)} · {ago(u.created_at)}
                      </span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-ink-3">None yet.</p>
              )}
            </section>
          </div>
        </Panel>
      </div>
    </div>
  );
}
