"use client";

import Link from "next/link";
import { AreaChart } from "@/components/charts/AreaChart";
import { Donut } from "@/components/charts/Donut";
import { ProgressRing } from "@/components/charts/ProgressRing";
import { CHART_COLORS } from "@/components/charts/scale";
import {
  EmptyState,
  PageHero,
  Panel,
  StatusPill,
  rowClass,
  rowLinkClass,
} from "@/components/kit";
import { UiIcon } from "@/components/ui-icon";
import { usePageData } from "@/components/browser-page";
import type { AnalyticsInsights, StudentStanding } from "@/lib/admin-api";
import { Meter, RowArrow, plural } from "../admin-kit";

const [GOLD, BLUE, GREEN, PLUM, GREY] = CHART_COLORS;
const n = (v: number) => v.toLocaleString("en-IN");
const shortDay = (iso: string) =>
  new Intl.DateTimeFormat("en-IN", {
    day: "numeric",
    month: "short",
    timeZone: "UTC",
  }).format(new Date(`${iso}T00:00:00Z`));

type Analytics = {
  classes: {
    id: number;
    slug?: string;
    label: string;
    students: number;
    attendance_percent: number;
    avg_quiz_percent: number;
  }[];
  attendance_trend: { date: string; percent: number }[];
  totals: {
    lessons_completed: number;
    quiz_attempts: number;
    avg_quiz_percent: number;
  };
  insights?: AnalyticsInsights;
};

/** 2026-11-30: loaded in the browser (not in legacy). */
export function AnalyticsClient() {
  const { data, gate } = usePageData<Analytics>(
    "/admin/analytics",
    {},
    "analytics",
  );
  if (gate) return gate;
  if (!data) return null;
  const { classes, attendance_trend, totals, insights } = data;
  // Legacy analytics.blade.php: the mean of the 7 daily percentages.
  const avgAttendance = attendance_trend.length
    ? Math.round(
        attendance_trend.reduce((s, d) => s + d.percent, 0) /
          attendance_trend.length,
      )
    : 0;
  const best = attendance_trend.reduce<
    (typeof attendance_trend)[number] | null
  >((b, d) => (!b || d.percent > b.percent ? d : b), null);
  const students = classes.reduce((s, c) => s + c.students, 0);
  const e = insights?.engagement;

  return (
    <div className="space-y-6">
      <PageHero
        eyebrow="Insights"
        title="Analytics"
        subtitle="How your institution is learning: activity, engagement, scores, coursework and the AI tutor."
        stats={[
          {
            label: "Average test score",
            value: `${totals.avg_quiz_percent}%`,
            hint: plural(totals.quiz_attempts, "attempt"),
          },
          {
            label: "Attendance (7 days)",
            value: `${avgAttendance}%`,
            hint: best && best.percent ? `best ${best.date}` : "none marked",
          },
          e
            ? {
                label: "Active students",
                value: `${e.active_7d_percent}%`,
                hint: `${n(e.active_7d)} of ${n(e.students)} this week`,
              }
            : {
                label: "Test attempts",
                value: n(totals.quiz_attempts),
                hint: "total submitted",
              },
          {
            label: "Lessons completed",
            value: n(totals.lessons_completed),
            hint: students ? `by ${plural(students, "student")}` : undefined,
          },
        ]}
        aside={
          <ProgressRing
            value={totals.avg_quiz_percent}
            label="Test average"
            size={76}
            color={BLUE}
          />
        }
      />

      {insights && <Insights data={insights} />}

      <div className="grid gap-6 [&>*]:min-w-0 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        <Panel
          title="Attendance, last 7 days"
          subtitle={
            best && best.percent > 0
              ? `Best day ${best.date} · ${best.percent}%`
              : "No attendance marked this week"
          }
        >
          <ol
            className="flex h-52 items-end gap-2 sm:gap-3"
            aria-label="Attendance percent by day"
          >
            {attendance_trend.map((d) => (
              <li
                key={d.date}
                className="flex h-full flex-1 flex-col items-center justify-end gap-1.5"
              >
                <span
                  className={`text-xs tabular-nums ${d.percent ? "font-medium text-ink" : "text-ink-3"}`}
                >
                  {d.percent}%
                </span>
                <span
                  className="relative w-full max-w-12 flex-1 overflow-hidden rounded-lg bg-line/50"
                  aria-hidden
                >
                  <span
                    className="absolute inset-x-0 bottom-0 rounded-lg"
                    style={{
                      height: `${Math.min(100, d.percent)}%`,
                      background: GREEN,
                    }}
                  />
                </span>
                <span className="whitespace-nowrap text-[11px] text-ink-3">
                  {d.date}
                </span>
              </li>
            ))}
          </ol>
        </Panel>
        <SubjectsPanel subjects={insights?.subjects} />
      </div>

      <Panel
        title="By class"
        subtitle={
          classes.length
            ? `${plural(classes.length, "class", "classes")} · ${plural(students, "student")}`
            : undefined
        }
        flush
      >
        {classes.length ? (
          <ul className="divide-y divide-line">
            {classes.map((c) => (
              <li key={c.id} className={`${rowClass} flex-wrap`}>
                <div className="min-w-40 flex-1">
                  <Link
                    href={`/app/classes/${c.slug ?? c.id}`}
                    className={rowLinkClass}
                  >
                    {c.label}
                  </Link>
                  <p
                    className={`mt-0.5 text-xs ${c.students ? "text-ink-3" : "font-medium text-warning"}`}
                  >
                    {c.students
                      ? plural(c.students, "student")
                      : "No students yet"}
                  </p>
                </div>
                <div className="grid min-w-60 flex-[2] grid-cols-2 gap-6">
                  <Meter
                    label="Attendance"
                    value={c.attendance_percent}
                    color={GREEN}
                  />
                  <Meter
                    label="Test average"
                    value={c.avg_quiz_percent}
                    color={BLUE}
                  />
                </div>
                <RowArrow />
              </li>
            ))}
          </ul>
        ) : (
          <EmptyState
            icon="📈"
            title="No classes yet"
            hint="Create classes to compare them here."
            action={
              <Link
                href="/app/classes"
                className="text-sm font-semibold text-brand hover:underline"
              >
                Go to Classes →
              </Link>
            }
          />
        )}
      </Panel>
    </div>
  );
}

/** not in legacy (2026-11-29): the blocks behind GET /admin/analytics → insights. */
function Insights({ data }: { data: AnalyticsInsights }) {
  const {
    activity_30d: days,
    engagement: e,
    assignments: a,
    ai_tutor: ai,
  } = data;
  const sum = (k: "lessons" | "quizzes" | "ai_questions") =>
    days.reduce((s, d) => s + d[k], 0);
  const dormant = Math.max(0, e.students - e.active_30d - e.never_signed_in);
  return (
    <>
      <Panel
        title="Learning activity"
        subtitle={`Last 30 days · ${n(sum("lessons"))} lessons, ${n(sum("quizzes"))} tests, ${n(sum("ai_questions"))} AI questions`}
      >
        <AreaChart
          label="Daily learning activity"
          labels={days.map((d) => shortDay(d.date))}
          series={[
            {
              key: "lessons",
              label: "Lessons completed",
              color: GOLD,
              values: days.map((d) => d.lessons),
            },
            {
              key: "quizzes",
              label: "Tests submitted",
              color: BLUE,
              values: days.map((d) => d.quizzes),
            },
            {
              key: "ai",
              label: "AI tutor questions",
              color: PLUM,
              values: days.map((d) => d.ai_questions),
            },
          ]}
        />
      </Panel>

      <div className="grid gap-6 [&>*]:min-w-0 lg:grid-cols-3">
        <Panel
          title="Student engagement"
          subtitle="By last sign-in · inactive means 30+ days"
        >
          <Donut
            label="Students by last sign-in"
            centerLabel="students"
            size={132}
            slices={[
              { label: "This week", value: e.active_7d, color: GREEN },
              {
                label: "This month",
                value: e.active_30d - e.active_7d,
                color: BLUE,
              },
              { label: "Inactive", value: dormant, color: GOLD },
              { label: "Never", value: e.never_signed_in, color: GREY },
            ]}
          />
          {e.never_signed_in > 0 && (
            <p className="mt-4 rounded-lg bg-warning/10 px-3 py-2 text-xs text-ink-2">
              <strong className="font-semibold text-ink">
                {plural(e.never_signed_in, "student")}
              </strong>{" "}
              never signed in. Share their login details or the school code.
            </p>
          )}
        </Panel>

        <Panel
          title="Assignments"
          subtitle={`${plural(a.published, "published assignment")}${a.overdue ? ` · ${a.overdue} past due` : ""}`}
        >
          <div className="flex items-center gap-5">
            <ProgressRing
              value={a.published ? a.submission_percent : null}
              label="Handed in"
              caption="of expected work"
              size={96}
              color={GREEN}
            />
            <dl className="grid flex-1 gap-3 text-sm">
              <Stat label="Submissions" value={a.submissions} />
              <Stat label="Graded" value={a.graded} />
              <Stat
                label="Waiting to grade"
                value={a.pending_grading}
                warn={a.pending_grading > 0}
              />
            </dl>
          </div>
        </Panel>

        <Panel title="AI tutor" subtitle="Last 30 days">
          <div className="grid grid-cols-3 gap-3">
            <Tile icon="💬" label="Questions" value={ai.questions_30d} />
            <Tile icon="🗂️" label="Sessions" value={ai.sessions_30d} />
            <Tile icon="🎓" label="Students" value={ai.students_30d} />
          </div>
          <div className="mt-4">
            <Meter
              label="Students using the tutor"
              value={e.students ? (ai.students_30d / e.students) * 100 : 0}
              color={PLUM}
            />
          </div>
        </Panel>
      </div>

      <div className="grid gap-6 [&>*]:min-w-0 lg:grid-cols-2">
        <Standings
          title="Top performers"
          subtitle="Highest test average"
          rows={data.top_students}
          empty="No test results yet."
        />
        <Standings
          title="Needs attention"
          subtitle="Test average below 50%, weakest first"
          rows={data.needs_attention}
          empty="No student is averaging below 50%. 🎉"
          warn
        />
      </div>
    </>
  );
}

function SubjectsPanel({
  subjects,
}: {
  subjects?: AnalyticsInsights["subjects"];
}) {
  if (!subjects) return <span />;
  return (
    <Panel title="Subjects" subtitle="Test average and pass rate">
      {subjects.length ? (
        <ul className="space-y-4">
          {subjects.map((s) => (
            <li key={s.id}>
              <p className="mb-1.5 flex justify-between gap-2 text-sm">
                <span className="truncate font-medium text-ink">{s.name}</span>
                <span className="shrink-0 text-xs text-ink-3">
                  {plural(s.quiz_attempts, "attempt")}
                </span>
              </p>
              <div className="grid grid-cols-2 gap-4">
                <Meter
                  label="Average"
                  value={s.avg_quiz_percent}
                  color={BLUE}
                />
                <Meter label="Passed" value={s.pass_percent} color={GREEN} />
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <EmptyState
          icon="📚"
          title="No test results yet"
          hint="Subject scores appear once students submit tests."
        />
      )}
    </Panel>
  );
}

function Standings({
  title,
  subtitle,
  rows,
  empty,
  warn,
}: {
  title: string;
  subtitle: string;
  rows: StudentStanding[];
  empty: string;
  warn?: boolean;
}) {
  return (
    <Panel title={title} subtitle={subtitle} flush>
      {rows.length ? (
        <ol className="divide-y divide-line">
          {rows.map((s, i) => (
            <li key={s.id} className={`${rowClass} items-center`}>
              <span
                className={`grid size-8 shrink-0 place-items-center rounded-full text-xs font-semibold ${warn ? "bg-warning/15 text-warning" : i === 0 ? "bg-primary-light text-brand" : "bg-page text-ink-2 ring-1 ring-line"}`}
              >
                {i + 1}
              </span>
              <div className="min-w-0 flex-1">
                <Link href={`/app/students/${s.id}`} className={rowLinkClass}>
                  {s.name}
                </Link>
                <p className="mt-0.5 text-xs text-ink-3">
                  {plural(s.quiz_attempts, "test", "tests")} ·{" "}
                  {plural(s.lessons_completed, "lesson")} completed
                </p>
              </div>
              <StatusPill
                tone={
                  s.avg_quiz_percent >= 75
                    ? "success"
                    : s.avg_quiz_percent >= 50
                      ? "warning"
                      : "danger"
                }
              >
                {s.avg_quiz_percent}%
              </StatusPill>
              <RowArrow />
            </li>
          ))}
        </ol>
      ) : (
        <p className="px-5 py-8 text-center text-sm text-ink-3">{empty}</p>
      )}
    </Panel>
  );
}

function Stat({
  label,
  value,
  warn,
}: {
  label: string;
  value: number;
  warn?: boolean;
}) {
  return (
    <div className="flex items-baseline justify-between gap-2 border-b border-line pb-2 last:border-0 last:pb-0">
      <dt className="text-ink-2">{label}</dt>
      <dd
        className={`font-semibold tabular-nums ${warn ? "text-warning" : "text-ink"}`}
      >
        {n(value)}
      </dd>
    </div>
  );
}

function Tile({
  icon,
  label,
  value,
}: {
  icon: string;
  label: string;
  value: number;
}) {
  return (
    <div className="rounded-xl bg-page p-3 ring-1 ring-line">
      <UiIcon icon={icon} className="size-4 text-ink-3" />
      <p className="mt-2 text-xl font-semibold tabular-nums text-ink">
        {n(value)}
      </p>
      <p className="text-xs text-ink-3">{label}</p>
    </div>
  );
}
