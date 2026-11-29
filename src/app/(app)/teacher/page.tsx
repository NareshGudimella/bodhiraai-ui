import Link from "next/link";
import { Donut } from "@/components/charts/Donut";
import { ProgressRing } from "@/components/charts/ProgressRing";
import { CHART_COLORS } from "@/components/charts/scale";
import { EmptyState, PageHero, Panel, StatusPill, heroPrimary, heroSecondary, rowClass, rowLinkClass } from "@/components/kit";
import { teacherApi } from "@/lib/teacher-api";
import { when } from "@/app/(app)/student/live/live-card";
import { RowArrow, plural } from "./parts";

const [GOLD, BLUE, GREEN] = CHART_COLORS;

const QUICK_ACTIONS = [
  { href: "/assignments/new", icon: "📝", title: "Create assignment", sub: "Assign tasks to students" },
  { href: "/quizzes", icon: "❓", title: "My quizzes", sub: "View published quizzes" },
  { href: "/live-classes/new", icon: "📹", title: "Schedule live class", sub: "Plan and host a session" },
  { href: "/classes", icon: "📊", title: "View reports", sub: "Track progress" },
];

export default async function TeacherHome() {
  // The live list feeds the "Up next" panel (not in legacy's dashboard); the page still renders without it.
  const [{ teacher, stats, classes, recent_submissions }, live] = await Promise.all([
    teacherApi.home(),
    teacherApi.liveClasses().catch(() => []),
  ]);
  const now = new Date();
  const hour = Number(new Intl.DateTimeFormat("en-IN", { hour: "numeric", hour12: false, timeZone: "Asia/Kolkata" }).format(now)) % 24;
  const greeting = hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";
  const today = new Intl.DateTimeFormat("en-IN", { weekday: "long", day: "numeric", month: "long", timeZone: "Asia/Kolkata" }).format(now);

  const toGrade = recent_submissions.filter((s) => !s.graded).length;
  const upNext = live.filter((c) => c.live_status === "live" || c.live_status === "scheduled").reverse().slice(0, 4);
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
              <Link href="/assignments" className="font-medium text-warning hover:underline">{plural(stats.pending_grading, "submission")} to grade</Link>
            ) : (
              "Nothing waiting to be graded"
            )}
          </>
        }
        actions={
          <>
            <Link href="/live-classes/new" className={heroSecondary}>Schedule live class</Link>
            <Link href="/assignments/new" className={heroPrimary}>+ New assignment</Link>
          </>
        }
        stats={[
          { label: "Classes", value: stats.classes_count, hint: plural(stats.students_count, "student") },
          { label: "To grade", value: stats.pending_grading, hint: stats.pending_grading ? "submissions waiting" : "all caught up" },
          { label: "Active assignments", value: stats.assignments_active, hint: "open for submission" },
          { label: "Published quizzes", value: stats.quizzes_published, hint: "visible to students" },
        ]}
        aside={
          <ProgressRing
            value={attendanceTaken ? stats.attendance_today_percent : null}
            label="Attendance today"
            caption={attendanceTaken ? plural(stats.attendance_today, "record") : "Not taken yet"}
            size={76}
            color={GREEN}
          />
        }
      />

      <div className="grid items-start gap-6 [&>*]:min-w-0 lg:grid-cols-12">
        <Panel
          title="Your classes"
          subtitle={classes.length ? `${plural(classes.length, "class", "classes")} · ${plural(stats.students_count, "student")}` : undefined}
          action={<Link href="/classes" className="text-sm font-medium text-primary-dark hover:underline">All classes</Link>}
          flush
          className="lg:col-span-7"
        >
          {classes.length ? (
            <ul className="divide-y divide-line">
              {classes.map((c) => (
                <li key={c.id} className={`${rowClass} items-center`}>
                  <span aria-hidden className="grid size-10 shrink-0 place-items-center rounded-xl bg-primary-light text-sm font-semibold text-brand ring-1 ring-line">
                    {c.label.match(/\d+/)?.[0] ?? "🏫"}
                  </span>
                  <div className="min-w-0 flex-1">
                    <Link href={`/classes/${c.slug ?? c.id}`} className={rowLinkClass}>{c.label}</Link>
                    <div className="mt-1.5 flex items-center gap-3">
                      <span aria-hidden className="h-1.5 w-full max-w-48 overflow-hidden rounded-full bg-line/70">
                        <span className="block h-full rounded-full bg-primary-dark" style={{ width: `${(c.students_count / maxStudents) * 100}%` }} />
                      </span>
                      <span className={`shrink-0 text-xs ${c.students_count ? "text-ink-3" : "font-medium text-warning"}`}>
                        {c.students_count ? plural(c.students_count, "student") : "No students yet"}
                      </span>
                    </div>
                  </div>
                  <Link href={`/classes/${c.slug ?? c.id}/attendance`} className={`relative z-10 hidden sm:inline-flex ${heroSecondary}`}>Attendance</Link>
                  <RowArrow />
                </li>
              ))}
            </ul>
          ) : (
            <EmptyState icon="🏫" title="No classes assigned yet" hint="Your school admin assigns classes to you." />
          )}
        </Panel>

        <Panel title="Recent submissions" subtitle={recent_submissions.length ? `${toGrade} to grade · ${recent_submissions.length - toGrade} graded` : undefined} className="lg:col-span-5">
          {recent_submissions.length ? (
            <div className="space-y-5">
              <Donut
                label="Recent submissions"
                centerLabel="recent"
                size={120}
                slices={[
                  { label: "To grade", value: toGrade, color: GOLD },
                  { label: "Graded", value: recent_submissions.length - toGrade, color: GREEN },
                ]}
              />
              <ul className="-mx-5 -mb-5 divide-y divide-line border-t border-line">
                {recent_submissions.map((s) => (
                  <li key={s.id} className="flex items-start gap-3 px-5 py-3">
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium text-ink">{s.assignment_title ?? "Assignment"}</p>
                      <p className="truncate text-xs text-ink-3">{[s.student, s.class, s.submitted_at].filter(Boolean).join(" · ")}</p>
                    </div>
                    <StatusPill tone={s.graded ? "success" : "warning"}>{s.graded ? "Graded" : "To grade"}</StatusPill>
                  </li>
                ))}
              </ul>
            </div>
          ) : (
            <EmptyState icon="📥" title="No submissions yet" hint="Work your students hand in shows up here." />
          )}
        </Panel>

        <Panel
          title="Up next"
          subtitle="Scheduled and running live classes"
          action={<Link href="/live-classes" className="text-sm font-medium text-primary-dark hover:underline">All live classes</Link>}
          flush
          className="lg:col-span-7"
        >
          {upNext.length ? (
            <ul className="divide-y divide-line">
              {upNext.map((c) => (
                <li key={c.id} className={rowClass}>
                  <span aria-hidden className="grid size-10 shrink-0 place-items-center rounded-xl text-lg ring-1 ring-line" style={{ background: `color-mix(in srgb, ${BLUE} 14%, var(--card))` }}>🎥</span>
                  <div className="min-w-0 flex-1">
                    <Link href={`/live-classes/${c.slug ?? c.id}`} className={rowLinkClass}>{c.title}</Link>
                    <p className="mt-0.5 truncate text-xs text-ink-3">{when(c.scheduled_at)} · {c.duration_min} min · {c.audience.label}</p>
                  </div>
                  <StatusPill tone={c.live_status === "live" ? "success" : "warning"}>{c.live_status === "live" ? "Live now" : "Scheduled"}</StatusPill>
                  <RowArrow />
                </li>
              ))}
            </ul>
          ) : (
            <EmptyState icon="🎥" title="Nothing scheduled" hint="Plan a live session for one of your classes." action={<Link href="/live-classes/new" className={heroPrimary}>Schedule live class</Link>} />
          )}
        </Panel>

        <Panel title="Quick actions" flush className="lg:col-span-5">
          <ul className="divide-y divide-line">
            {QUICK_ACTIONS.map((q) => (
              <li key={q.href} className={`${rowClass} items-center py-3`}>
                <span aria-hidden className="grid size-9 shrink-0 place-items-center rounded-lg bg-page text-base ring-1 ring-line">{q.icon}</span>
                <span className="min-w-0 flex-1">
                  <Link href={q.href} className={`${rowLinkClass} block text-sm`}>{q.title}</Link>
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
