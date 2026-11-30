"use client";

import Link from "next/link";
import { UiIcon } from "@/components/ui-icon";
import { Donut } from "@/components/charts/Donut";
import { ProgressRing } from "@/components/charts/ProgressRing";
import { CHART_COLORS } from "@/components/charts/scale";
import {
  EmptyState,
  PageHero,
  Panel,
  StatusPill,
  heroPrimary,
  heroSecondary,
  rowClass,
  rowLinkClass,
} from "@/components/kit";
import {
  LoadFailed,
  PageSkeleton,
  usePaywallOn402,
} from "@/components/browser-page";
import type { ClassOverview, teacherApi } from "@/lib/teacher-api";
import { useBrowserData } from "@/lib/use-browser-data";
import { RowArrow, plural } from "./parts";

const [GOLD, BLUE, GREEN] = CHART_COLORS;

const QUICK_ACTIONS = [
  {
    href: "/app/assignments/new",
    icon: "📝",
    title: "Create assignment",
    sub: "Assign tasks to students",
  },
  {
    href: "/app/tests",
    icon: "❓",
    title: "My tests",
    sub: "View published tests",
  },
  {
    href: "/app/attendance",
    icon: "✅",
    title: "Take attendance",
    sub: "Today's registers",
  },
  {
    href: "/app/grading",
    icon: "📥",
    title: "Grade submissions",
    sub: "Work waiting for marks",
  },
  {
    href: "/app/reports",
    icon: "📈",
    title: "Class reports",
    sub: "Attendance, scores and coursework",
  },
];

type Home = Awaited<ReturnType<typeof teacherApi.home>>;

/** 2026-11-30: loaded in the browser (not in legacy). */
export function HomeClient() {
  const home = useBrowserData<Home>("/teacher/home");
  // The overview feeds "Today's registers" (not in legacy's dashboard); the page still renders without it.
  const ov = useBrowserData<ClassOverview[]>("/teacher/overview");
  usePaywallOn402(home.error);
  if (home.loading || ov.loading)
    return <PageSkeleton label="Loading dashboard" />;
  if (home.error || !home.data)
    return (
      <LoadFailed
        error={home.error}
        what="your dashboard"
        reload={() => void home.reload()}
      />
    );
  const { teacher, stats, classes, recent_submissions } = home.data;
  const overview = ov.data ?? [];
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

  const toGrade = recent_submissions.filter((s) => !s.graded).length;
  const unmarked = overview.filter(
    (c) => !c.marked_today && c.students_count > 0,
  );
  const maxStudents = Math.max(1, ...classes.map((c) => c.students_count));
  const attendanceTaken = stats.attendance_today > 0;

  return (
    <div className="space-y-6">
      <PageHero
        eyebrow={today}
        title={`${greeting}, ${teacher.name.split(" ")[0]}`}
        subtitle={
          <>
            {teacher.school && <>{teacher.school} · </>}
            {stats.pending_grading > 0 ? (
              <Link
                href="/app/assignments"
                className="font-medium text-warning hover:underline"
              >
                {plural(stats.pending_grading, "submission")} to grade
              </Link>
            ) : (
              "Nothing waiting to be graded"
            )}
          </>
        }
        actions={
          <>
            <Link href="/app/attendance" className={heroSecondary}>
              Take attendance
            </Link>
            <Link href="/app/assignments/new" className={heroPrimary}>
              + New assignment
            </Link>
          </>
        }
        stats={[
          {
            label: "Classes",
            value: stats.classes_count,
            hint: plural(stats.students_count, "student"),
          },
          {
            label: "To grade",
            value: stats.pending_grading,
            hint: stats.pending_grading
              ? "submissions waiting"
              : "all caught up",
          },
          {
            label: "Active assignments",
            value: stats.assignments_active,
            hint: "open for submission",
          },
          {
            label: "Published tests",
            value: stats.quizzes_published,
            hint: "visible to students",
          },
        ]}
        aside={
          <ProgressRing
            value={attendanceTaken ? stats.attendance_today_percent : null}
            label="Attendance today"
            caption={
              attendanceTaken
                ? plural(stats.attendance_today, "record")
                : "Not taken yet"
            }
            size={76}
            color={GREEN}
          />
        }
      />

      <div className="grid items-start gap-6 [&>*]:min-w-0 lg:grid-cols-12">
        <Panel
          title="Your classes"
          subtitle={
            classes.length
              ? `${plural(classes.length, "class", "classes")} · ${plural(stats.students_count, "student")}`
              : undefined
          }
          action={
            <Link
              href="/app/classes"
              className="text-sm font-medium text-primary-dark hover:underline"
            >
              All classes
            </Link>
          }
          flush
          className="lg:col-span-7"
        >
          {classes.length ? (
            <ul className="divide-y divide-line">
              {classes.map((c) => (
                <li key={c.id} className={`${rowClass} items-center`}>
                  <span
                    aria-hidden
                    className="grid size-10 shrink-0 place-items-center rounded-xl bg-primary-light text-sm font-semibold text-brand ring-1 ring-line"
                  >
                    {c.label.match(/\d+/)?.[0] ?? "🏫"}
                  </span>
                  <div className="min-w-0 flex-1">
                    <Link
                      href={`/app/classes/${c.slug ?? c.id}`}
                      className={rowLinkClass}
                    >
                      {c.label}
                    </Link>
                    <div className="mt-1.5 flex items-center gap-3">
                      <span
                        aria-hidden
                        className="h-1.5 w-full max-w-48 overflow-hidden rounded-full bg-line/70"
                      >
                        <span
                          className="block h-full rounded-full bg-primary-dark"
                          style={{
                            width: `${(c.students_count / maxStudents) * 100}%`,
                          }}
                        />
                      </span>
                      <span
                        className={`shrink-0 text-xs ${c.students_count ? "text-ink-3" : "font-medium text-warning"}`}
                      >
                        {c.students_count
                          ? plural(c.students_count, "student")
                          : "No students yet"}
                      </span>
                    </div>
                  </div>
                  <Link
                    href={`/app/classes/${c.slug ?? c.id}/attendance`}
                    className={`relative z-10 hidden sm:inline-flex ${heroSecondary}`}
                  >
                    Attendance
                  </Link>
                  <RowArrow />
                </li>
              ))}
            </ul>
          ) : (
            <EmptyState
              icon="🏫"
              title="No classes assigned yet"
              hint="Your school admin assigns classes to you."
            />
          )}
        </Panel>

        <Panel
          title="Recent submissions"
          subtitle={
            recent_submissions.length
              ? `${toGrade} to grade · ${recent_submissions.length - toGrade} graded`
              : undefined
          }
          className="lg:col-span-5"
        >
          {recent_submissions.length ? (
            <div className="space-y-5">
              <Donut
                label="Recent submissions"
                centerLabel="recent"
                size={120}
                slices={[
                  { label: "To grade", value: toGrade, color: GOLD },
                  {
                    label: "Graded",
                    value: recent_submissions.length - toGrade,
                    color: GREEN,
                  },
                ]}
              />
              <ul className="-mx-5 -mb-5 divide-y divide-line border-t border-line">
                {recent_submissions.map((s) => (
                  <li key={s.id} className="flex items-start gap-3 px-5 py-3">
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium text-ink">
                        {s.assignment_title ?? "Assignment"}
                      </p>
                      <p className="truncate text-xs text-ink-3">
                        {[s.student, s.class, s.submitted_at]
                          .filter(Boolean)
                          .join(" · ")}
                      </p>
                    </div>
                    <StatusPill tone={s.graded ? "success" : "warning"}>
                      {s.graded ? "Graded" : "To grade"}
                    </StatusPill>
                  </li>
                ))}
              </ul>
            </div>
          ) : (
            <EmptyState
              icon="📥"
              title="No submissions yet"
              hint="Work your students hand in shows up here."
            />
          )}
        </Panel>

        <Panel
          title="Today's registers"
          subtitle={
            overview.length
              ? unmarked.length
                ? `${plural(unmarked.length, "class", "classes")} not marked yet`
                : "Every register is marked"
              : undefined
          }
          action={
            <Link
              href="/app/attendance"
              className="text-sm font-medium text-primary-dark hover:underline"
            >
              Attendance
            </Link>
          }
          flush
          className="lg:col-span-7"
        >
          {overview.length ? (
            <ul className="divide-y divide-line">
              {overview.map((c) => (
                <li key={c.id} className={`${rowClass} items-center`}>
                  <span
                    aria-hidden
                    className="grid size-10 shrink-0 place-items-center rounded-xl text-sm font-semibold ring-1 ring-line"
                    style={{
                      background: `color-mix(in srgb, ${c.marked_today ? GREEN : BLUE} 14%, var(--card))`,
                    }}
                  >
                    {c.grade}
                  </span>
                  <div className="min-w-0 flex-1">
                    <Link
                      href={`/app/classes/${c.slug ?? c.id}/attendance`}
                      className={rowLinkClass}
                    >
                      {c.label}
                    </Link>
                    <p className="mt-0.5 truncate text-xs text-ink-3">
                      {plural(c.students_count, "student")} · 30-day attendance{" "}
                      {c.attendance_30d_percent == null
                        ? "–"
                        : `${c.attendance_30d_percent}%`}
                    </p>
                  </div>
                  <StatusPill
                    tone={
                      c.marked_today
                        ? "success"
                        : c.students_count
                          ? "warning"
                          : "neutral"
                    }
                  >
                    {c.marked_today
                      ? "Marked"
                      : c.students_count
                        ? "Not marked"
                        : "No students"}
                  </StatusPill>
                  <RowArrow />
                </li>
              ))}
            </ul>
          ) : (
            <EmptyState
              icon="✅"
              title="No classes yet"
              hint="Registers appear once your school assigns you a class."
            />
          )}
        </Panel>

        <Panel title="Quick actions" flush className="lg:col-span-5">
          <ul className="divide-y divide-line">
            {QUICK_ACTIONS.map((q) => (
              <li key={q.href} className={`${rowClass} items-center py-3`}>
                <span
                  aria-hidden
                  className="grid size-9 shrink-0 place-items-center rounded-lg bg-page text-ink-2 ring-1 ring-line"
                >
                  <UiIcon icon={q.icon} className="size-[18px]" />
                </span>
                <span className="min-w-0 flex-1">
                  <Link
                    href={q.href}
                    className={`${rowLinkClass} block text-sm`}
                  >
                    {q.title}
                  </Link>
                  <span className="block text-xs text-ink-3">{q.sub}</span>
                </span>
                <RowArrow />
              </li>
            ))}
          </ul>
        </Panel>
      </div>
    </div>
  );
}
