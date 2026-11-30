"use client";

import Link from "next/link";
import type { CSSProperties } from "react";
import { UiIcon } from "@/components/ui-icon";
import { Donut } from "@/components/charts/Donut";
import { ProgressRing } from "@/components/charts/ProgressRing";
import { CHART_COLORS } from "@/components/charts/scale";
import {
  EmptyState,
  Panel,
  StatusPill,
  heroPrimary,
  heroSecondary,
  rowLinkClass,
} from "@/components/kit";
import {
  LoadFailed,
  PageSkeleton,
  usePaywallOn402,
} from "@/components/browser-page";
import { useShell } from "@/components/client-shell";
import type { adminApi } from "@/lib/admin-api";
import type { billingApi, Plan } from "@/lib/billing-api";
import { useBrowserData } from "@/lib/use-browser-data";
import { personHref } from "@/lib/people";
import { inr } from "../super/format";
import { RowArrow, plural, rowCenter } from "./admin-kit";

const [GOLD, BLUE, GREEN] = CHART_COLORS;

/** Tinted tile colours for the metric cards and quick actions (light and dark safe). */
const TONE = {
  violet: "#7c3aed",
  blue: "#2563eb",
  green: "#16a34a",
  amber: "#d97706",
  rose: "#e11d48",
  teal: "#0d9488",
} as const;
const tile = (c: string): CSSProperties => ({
  background: `color-mix(in srgb, ${c} 12%, var(--card))`,
  color: c,
});

const scoreTone = (p: number) =>
  p >= 75 ? "success" : p >= 40 ? "neutral" : "warning";
const initials = (n: string) =>
  n
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase())
    .join("") || "?";
const AVATAR = [
  TONE.violet,
  TONE.blue,
  TONE.green,
  TONE.amber,
  TONE.rose,
  TONE.teal,
];

/**
 * 2026-11-30: loaded in the browser straight from the API (not in legacy), not by the web server.
 * Legacy admin/home.blade.php: the same figures (stat cards linking to their lists, quick actions,
 * recent sign-ups and quiz results). Layout not in legacy (2026-11-29): greeting, tinted metric
 * cards, a set-up checklist for new institutions, quick-action tiles.
 */
type Home = Awaited<ReturnType<typeof adminApi.home>>;
type Billing = Awaited<ReturnType<typeof billingApi.school>>;

export function AdminHomeClient() {
  const { user } = useShell();
  const { data, error, loading, reload } = useBrowserData<Home>("/admin/home");
  // Plan details only for the institution admin (branch managers have no billing); a failure just hides the card.
  const isAdmin = user?.role === "admin";
  const { data: billing, loading: billingLoading } = useBrowserData<Billing>(
    isAdmin ? "/admin/billing" : null,
  );
  const { data: pricing, loading: pricingLoading } = useBrowserData<{
    individual: Plan[];
    school: Plan[];
  }>(isAdmin ? "/pricing" : null);
  usePaywallOn402(error);
  if (loading || !user || billingLoading || pricingLoading)
    return <PageSkeleton label="Loading dashboard" />;
  if (error || !data)
    return (
      <LoadFailed
        error={error}
        what="the dashboard"
        icon="🏫"
        reload={() => void reload()}
      />
    );
  const { admin, stats, recent_signups, recent_attempts } = data;
  const people = stats.students + stats.teachers + stats.parents;
  const perTeacher = stats.teachers
    ? Math.round(stats.students / stats.teachers)
    : null;
  const avgScore = recent_attempts.length
    ? Math.round(
        recent_attempts.reduce((n, a) => n + a.percent, 0) /
          recent_attempts.length,
      )
    : null;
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
    timeZone: "Asia/Kolkata",
  }).format(now);

  const metrics = [
    {
      label: "Students",
      value: stats.students,
      hint:
        perTeacher !== null ? `≈ ${perTeacher} per teacher` : "no teachers yet",
      href: "/app/students",
      icon: "🎓",
      color: TONE.violet,
    },
    {
      label: "Teachers",
      value: stats.teachers,
      hint: plural(stats.classes, "class", "classes"),
      href: "/app/teachers",
      icon: "🧑‍🏫",
      color: TONE.blue,
    },
    {
      label: "Parents",
      value: stats.parents,
      hint: stats.students
        ? `${Math.round((stats.parents / stats.students) * 100)}% of students`
        : "—",
      href: "/app/parents",
      icon: "👪",
      color: TONE.green,
    },
    {
      label: "Classes",
      value: stats.classes,
      hint: plural(stats.subjects, "subject"),
      href: "/app/classes",
      icon: "🏫",
      color: TONE.amber,
    },
  ];

  // Set-up checklist: what a new institution does first, ticked from the live figures.
  const steps = [
    {
      done: stats.teachers > 0,
      title: "Add your teachers",
      hint: "They create classes, assignments and tests",
      href: "/app/teachers/new",
    },
    {
      done: stats.classes > 0,
      title: "Create classes",
      hint: "Group students by grade and section",
      href: "/app/classes",
    },
    {
      done: stats.subjects > 0,
      title: "Add subjects",
      hint: "Link subjects and teachers to each class",
      href: "/app/subjects",
    },
    {
      done: stats.students > 0,
      title: "Enrol students",
      hint: "Add students, then place them in classes",
      href: "/app/students/new",
    },
    {
      done: stats.parents > 0,
      title: "Invite parents",
      hint: "Parents follow progress and attendance",
      href: "/app/parents/new",
    },
    {
      done: stats.active_assignments > 0,
      title: "Publish the first assignment",
      hint: "Teachers do this from their panel",
      href: "/app/classes",
    },
  ];
  const done = steps.filter((s) => s.done).length;

  const quick = [
    {
      href: "/app/students/new",
      icon: "👤",
      title: "Add student",
      sub: "Or a teacher or parent from their pages",
      color: TONE.violet,
    },
    {
      href: "/app/classes",
      icon: "🏫",
      title: "Add class",
      sub: "A new class or section",
      color: TONE.amber,
    },
    {
      href: "/app/subjects",
      icon: "📚",
      title: "Subjects",
      sub: "Create and assign",
      color: TONE.blue,
    },
    {
      href: "/app/analytics",
      icon: "📈",
      title: "Analytics",
      sub: "Performance and trends",
      color: TONE.teal,
    },
  ];

  return (
    <div className="space-y-6">
      {/* Greeting */}
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div className="min-w-0">
          <p className="text-xs font-medium text-ink-3">{today}</p>
          <h1 className="text-2xl font-semibold tracking-tight text-ink">
            {greeting}, {admin.name.split(" ")[0]}
          </h1>
          <p className="mt-1 flex flex-wrap items-center gap-2 text-sm text-ink-2">
            <span className="font-medium text-ink">
              {admin.school ?? "Your institution"}
            </span>
            {admin.school_code && (
              <span className="rounded-md bg-card px-1.5 py-0.5 font-mono text-[11px] text-ink-2 ring-1 ring-inset ring-line">
                {admin.school_code}
              </span>
            )}
            <span className="text-ink-3">
              · {plural(people, "person", "people")}
            </span>
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link href="/app/analytics" className={heroSecondary}>
            View analytics
          </Link>
          <Link href="/app/students/new" className={heroPrimary}>
            + Add student
          </Link>
        </div>
      </header>

      {/* Metric cards */}
      <div className="grid grid-cols-2 gap-3 [&>*]:min-w-0 sm:gap-4 lg:grid-cols-4">
        {metrics.map((m) => (
          <Link
            key={m.label}
            href={m.href}
            className="group rounded-xl bg-card p-4 shadow-card ring-1 ring-line transition hover:-translate-y-0.5 hover:shadow-lg"
          >
            <div className="flex items-start justify-between gap-3">
              <span
                aria-hidden
                className="grid size-10 place-items-center rounded-xl"
                style={tile(m.color)}
              >
                <UiIcon icon={m.icon} className="size-5" />
              </span>
              <span
                aria-hidden
                className="text-ink-3 transition group-hover:translate-x-0.5 group-hover:text-ink"
              >
                →
              </span>
            </div>
            <p className="mt-3 text-[13px] font-medium text-ink-2">{m.label}</p>
            <p className="text-3xl font-semibold tabular-nums tracking-tight text-ink">
              {m.value.toLocaleString("en-IN")}
            </p>
            <p className="mt-0.5 truncate text-xs text-ink-3">{m.hint}</p>
          </Link>
        ))}
      </div>

      {billing?.school && (
        <PlanCard
          school={billing.school}
          plans={pricing?.school ?? []}
          studentsUsed={billing.students_used}
          teachers={stats.teachers}
        />
      )}

      {/* Set-up checklist, until everything is done */}
      {done < steps.length && (
        <section
          aria-labelledby="setup"
          className="overflow-hidden rounded-2xl bg-card shadow-card ring-1 ring-line"
        >
          <header
            className="flex flex-wrap items-center gap-4 border-b border-line px-5 py-4"
            style={{
              background: `linear-gradient(90deg, color-mix(in srgb, ${TONE.violet} 7%, var(--card)), var(--card))`,
            }}
          >
            <span
              aria-hidden
              className="grid size-10 place-items-center rounded-xl"
              style={tile(TONE.violet)}
            >
              <UiIcon icon="🎯" className="size-5" />
            </span>
            <div className="min-w-0 flex-1">
              <h2 id="setup" className="text-[15px] font-semibold text-ink">
                Set up your institution
              </h2>
              <p className="text-xs text-ink-3">
                {done} of {steps.length} done · finish these to get the most
                from Bodhira
              </p>
            </div>
            <div className="flex w-40 items-center gap-2">
              <span className="h-2 flex-1 overflow-hidden rounded-full bg-primary-light">
                <span
                  className="block h-full rounded-full"
                  style={{
                    width: `${(done / steps.length) * 100}%`,
                    background: TONE.violet,
                  }}
                />
              </span>
              <span className="text-xs font-semibold tabular-nums text-ink">
                {Math.round((done / steps.length) * 100)}%
              </span>
            </div>
          </header>
          <ol className="grid divide-y divide-line sm:grid-cols-2 sm:divide-y-0 lg:grid-cols-3">
            {steps.map((s, i) => (
              <li key={s.title} className="sm:border-b sm:border-line">
                <Link
                  href={s.href}
                  className="group flex items-start gap-3 px-5 py-3.5 transition hover:bg-primary-light/40"
                >
                  <span
                    aria-hidden
                    className={`mt-0.5 grid size-6 shrink-0 place-items-center rounded-full text-xs font-semibold ${s.done ? "bg-success text-white" : "bg-page text-ink-3 ring-1 ring-inset ring-line"}`}
                  >
                    {s.done ? (
                      <UiIcon icon="check" className="size-3.5" />
                    ) : (
                      i + 1
                    )}
                  </span>
                  <span className="min-w-0">
                    <span
                      className={`block text-sm font-medium ${s.done ? "text-ink-3 line-through" : "text-ink group-hover:underline"}`}
                    >
                      {s.title}
                    </span>
                    <span className="block text-xs text-ink-3">{s.hint}</span>
                  </span>
                </Link>
              </li>
            ))}
          </ol>
        </section>
      )}

      <div className="grid gap-6 [&>*]:min-w-0 lg:grid-cols-3">
        {/* Quick actions as tiles */}
        <Panel title="Quick actions" subtitle="Common jobs, one click away">
          <div className="grid grid-cols-2 gap-3">
            {quick.map((q) => (
              <Link
                key={q.title}
                href={q.href}
                className="group rounded-xl p-3.5 ring-1 ring-inset ring-line transition hover:-translate-y-0.5 hover:shadow-card"
                style={{
                  background: `color-mix(in srgb, ${q.color} 5%, var(--card))`,
                }}
              >
                <span
                  aria-hidden
                  className="grid size-9 place-items-center rounded-lg"
                  style={tile(q.color)}
                >
                  <UiIcon icon={q.icon} className="size-[18px]" />
                </span>
                <span className="mt-2.5 block text-sm font-semibold text-ink">
                  {q.title}
                </span>
                <span className="block truncate text-xs text-ink-3">
                  {q.sub}
                </span>
              </Link>
            ))}
          </div>
        </Panel>

        <Panel title="Today" subtitle="Attendance and coursework">
          <div className="grid grid-cols-2 gap-4">
            <ProgressRing
              value={stats.attendance_percent}
              label="Present today"
              caption="of marked students"
              color={GREEN}
            />
            <ProgressRing
              value={avgScore}
              label="Test average"
              caption={
                recent_attempts.length
                  ? `last ${plural(recent_attempts.length, "attempt")}`
                  : "no attempts yet"
              }
              color={BLUE}
            />
          </div>
          <dl className="mt-5 grid grid-cols-2 gap-3 border-t border-line pt-4 text-sm">
            <Link
              href="/app/subjects"
              className="rounded-xl bg-page px-3 py-2.5 ring-1 ring-inset ring-line transition hover:ring-primary"
            >
              <dt className="text-xs text-ink-3">Subjects</dt>
              <dd className="text-xl font-semibold tabular-nums text-ink">
                {stats.subjects}
              </dd>
            </Link>
            <div className="rounded-xl bg-page px-3 py-2.5 ring-1 ring-inset ring-line">
              <dt className="text-xs text-ink-3">Assignments</dt>
              <dd className="text-xl font-semibold tabular-nums text-ink">
                {stats.active_assignments}{" "}
                <span className="text-xs font-normal text-ink-3">
                  published
                </span>
              </dd>
            </div>
          </dl>
        </Panel>

        <Panel
          title="People"
          subtitle={`${plural(people, "account")} in your institution`}
        >
          {people ? (
            <Donut
              label="People by role"
              centerLabel="people"
              slices={[
                { label: "Students", value: stats.students, color: GOLD },
                { label: "Teachers", value: stats.teachers, color: BLUE },
                { label: "Parents", value: stats.parents, color: GREEN },
              ]}
            />
          ) : (
            <EmptyState
              icon="👥"
              title="No people yet"
              hint="Add students, teachers and parents to see the mix here."
            />
          )}
        </Panel>
      </div>

      <div className="grid gap-6 [&>*]:min-w-0 lg:grid-cols-2">
        <Panel
          title="Recent sign-ups"
          subtitle="Newest accounts first"
          flush
          action={
            <Link
              href="/app/students"
              className="text-xs font-semibold text-brand hover:underline"
            >
              Students →
            </Link>
          }
        >
          {recent_signups.length ? (
            <ul className="divide-y divide-line">
              {recent_signups.map((u, i) => (
                <li key={u.id} className={rowCenter}>
                  <span
                    aria-hidden
                    className="grid size-9 shrink-0 place-items-center rounded-full text-xs font-semibold"
                    style={tile(AVATAR[i % AVATAR.length])}
                  >
                    {initials(u.name)}
                  </span>
                  <span className="min-w-0 flex-1">
                    <Link
                      href={personHref(u.role, u.public_id ?? u.id)}
                      className={`${rowLinkClass} block truncate text-sm`}
                    >
                      {u.name}
                    </Link>
                    <span className="block text-xs text-ink-3">
                      {u.role_label ?? "User"}
                    </span>
                  </span>
                  <span className="shrink-0 text-xs text-ink-3">
                    {u.created_at}
                  </span>
                  <RowArrow />
                </li>
              ))}
            </ul>
          ) : (
            <EmptyState
              icon="👤"
              title="No people yet"
              action={
                <Link href="/app/students/new" className={heroPrimary}>
                  + Add student
                </Link>
              }
            />
          )}
        </Panel>

        <Panel
          title="Recent test results"
          subtitle="Latest submitted attempts"
          flush
        >
          {recent_attempts.length ? (
            <ul className="divide-y divide-line">
              {recent_attempts.map((a, i) => (
                <li key={i} className="flex items-center gap-3 px-5 py-3">
                  <span
                    aria-hidden
                    className="grid size-9 shrink-0 place-items-center rounded-full text-xs font-semibold"
                    style={tile(AVATAR[(i + 2) % AVATAR.length])}
                  >
                    {initials(a.student ?? "?")}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-medium text-ink">
                      {a.student}
                    </span>
                    <span className="block truncate text-xs text-ink-3">
                      {a.quiz} · {a.submitted_at}
                    </span>
                    <span
                      aria-hidden
                      className="mt-1.5 block h-1 w-full max-w-48 overflow-hidden rounded-full bg-line/70"
                    >
                      <span
                        className={`block h-full rounded-full ${a.percent >= 75 ? "bg-success" : a.percent >= 40 ? "bg-primary-dark" : "bg-warning"}`}
                        style={{ width: `${Math.max(2, a.percent)}%` }}
                      />
                    </span>
                  </span>
                  <StatusPill tone={scoreTone(a.percent)}>
                    {a.percent}%
                  </StatusPill>
                </li>
              ))}
            </ul>
          ) : (
            <EmptyState
              icon="📝"
              title="No test attempts yet"
              hint="Results show here as students submit tests."
            />
          )}
        </Panel>
      </div>
    </div>
  );
}

/** Days until a date (negative when past). */
function daysUntil(iso: string) {
  return Math.ceil(
    (new Date(iso).getTime() - new Date().setHours(0, 0, 0, 0)) / 86400000,
  );
}

function Seat({
  label,
  used,
  max,
  color,
}: {
  label: string;
  used: number;
  max: number | undefined;
  color: string;
}) {
  const pct = max ? Math.min(100, Math.round((used / max) * 100)) : 0;
  return (
    <div>
      <p className="flex items-baseline justify-between text-xs">
        <span className="text-ink-3">{label}</span>
        <span className="tabular-nums text-ink-2">
          <b className="font-semibold text-ink">
            {used.toLocaleString("en-IN")}
          </b>
          {max ? ` / ${max.toLocaleString("en-IN")}` : ""}
        </span>
      </p>
      <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-primary-light">
        <div
          className="h-full rounded-full"
          style={{
            width: `${Math.max(pct, 2)}%`,
            background: pct > 90 ? "var(--danger)" : color,
          }}
        />
      </div>
    </div>
  );
}

/**
 * not in legacy (2026-11-29): what the institution pays for, on its dashboard. The plan, when it
 * renews or lapses, seat use, and the plan's features; on Free, what the next plan unlocks.
 */
function PlanCard({
  school,
  plans,
  studentsUsed,
  teachers,
}: {
  school: {
    plan?: string;
    plan_expires_at?: string | null;
    max_students?: number;
    max_teachers?: number;
  };
  plans: Plan[];
  studentsUsed: number;
  teachers: number;
}) {
  const key = school.plan ?? "free";
  const sorted = [...plans]
    .filter((p) => p.is_active)
    .sort((a, b) => a.monthly_price - b.monthly_price);
  const plan = sorted.find((p) => p.key === `school_${key}` || p.key === key);
  const next = sorted.find((p) => p.monthly_price > (plan?.monthly_price ?? 0));
  const free = key === "free" || !plan;
  const days = school.plan_expires_at
    ? daysUntil(school.plan_expires_at)
    : null;
  const when = school.plan_expires_at
    ? new Date(school.plan_expires_at).toLocaleDateString("en-IN", {
        day: "numeric",
        month: "short",
        year: "numeric",
      })
    : null;
  const status = free
    ? { label: "Free plan", tone: "neutral" as const }
    : days === null
      ? { label: "Active", tone: "success" as const }
      : days < 0
        ? { label: `Expired ${when}`, tone: "danger" as const }
        : days <= 14
          ? {
              label: `Renews in ${days} day${days === 1 ? "" : "s"}`,
              tone: "warning" as const,
            }
          : { label: `Active until ${when}`, tone: "success" as const };
  const features = (free ? next?.features : plan?.features) ?? [];
  const brand = TONE.violet;
  return (
    <section
      aria-labelledby="your-plan"
      className="overflow-hidden rounded-2xl bg-card shadow-card ring-1 ring-line"
    >
      <div className="grid gap-0 lg:grid-cols-[minmax(0,22rem)_minmax(0,1fr)]">
        <div
          className="space-y-4 p-5 text-white"
          style={{
            background: `linear-gradient(135deg, ${brand}, color-mix(in srgb, ${brand} 55%, #0f172a))`,
          }}
        >
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-xs font-medium text-white/75">Your plan</p>
              <h2
                id="your-plan"
                className="text-2xl font-semibold tracking-tight"
              >
                {plan?.name ?? (free ? "Free" : key)}
              </h2>
              {plan?.tagline && (
                <p className="text-sm text-white/80">{plan.tagline}</p>
              )}
            </div>
            <span className="grid size-10 place-items-center rounded-xl bg-white/15 ring-1 ring-inset ring-white/25">
              <UiIcon icon="🏆" className="size-5" />
            </span>
          </div>
          <p className="flex flex-wrap items-center gap-2 text-sm">
            <span className="rounded-full bg-white p-0.5">
              <StatusPill tone={status.tone}>{status.label}</StatusPill>
            </span>
            {!free && plan && (
              <span className="text-white/85">
                {inr(plan.monthly_price)}/month
              </span>
            )}
          </p>
          <div className="space-y-3 rounded-xl bg-white p-3 text-ink">
            <Seat
              label="Student seats"
              used={studentsUsed}
              max={school.max_students}
              color={TONE.violet}
            />
            <Seat
              label="Teacher seats"
              used={teachers}
              max={school.max_teachers}
              color={TONE.blue}
            />
          </div>
        </div>
        <div className="flex flex-col p-5">
          <p className="text-sm font-semibold text-ink">
            {free
              ? `Unlock with ${next?.name ?? "a paid plan"}`
              : "Included in your plan"}
          </p>
          <p className="text-xs text-ink-3">
            {free
              ? "Everything below comes with an upgrade."
              : "Everything your institution can use today."}
          </p>
          {features.length ? (
            <ul className="mt-4 grid gap-2.5 sm:grid-cols-2">
              {features.map((f) => (
                <li
                  key={f}
                  className="flex items-start gap-2.5 text-sm text-ink-2"
                >
                  <span
                    aria-hidden
                    className={`mt-0.5 grid size-5 shrink-0 place-items-center rounded-full ${free ? "bg-page text-ink-3 ring-1 ring-inset ring-line" : "bg-success/15 text-success"}`}
                  >
                    <UiIcon icon={free ? "lock" : "check"} className="size-3" />
                  </span>
                  {f}
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-4 text-sm text-ink-3">
              Plan details aren\u2019t available right now.
            </p>
          )}
          <div className="mt-auto flex flex-wrap gap-2 pt-5">
            <Link
              href="/app/billing"
              className={free ? heroPrimary : heroSecondary}
            >
              {free ? "Upgrade plan" : "Manage plan & billing"}
            </Link>
            {!free && next && (
              <Link
                href="/app/billing"
                className="self-center text-xs font-medium text-brand hover:underline"
              >
                Compare with {next.name} →
              </Link>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
