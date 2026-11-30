"use client";

import Link from "next/link";
import { ProgressRing } from "@/components/charts/ProgressRing";
import {
  EmptyState,
  PageHero,
  Panel,
  heroPrimary,
  heroSecondary,
  rowClass,
  rowLinkClass,
} from "@/components/kit";
import { useShell } from "@/components/client-shell";
import type { Dashboard, StudentAssignment } from "@/lib/student-api";
import { useBrowserData } from "@/lib/use-browser-data";
import { usePageData } from "@/components/browser-page";
import { ContinueLearning } from "./continue-learning";
import { Icon, Meter, RowArrow, plural } from "./parts";
import { PerformanceOverview } from "./performance";
import { SubjectGrid } from "./subjects/subject-grid";

const QUIZ =
  "M10 18a8 8 0 1 0 0-16 8 8 0 0 0 0 16Zm-2.2-10a2.3 2.3 0 0 1 4.4.9c0 1.5-2.2 1.9-2.2 3.1M10 14.5h.01";

/** 2026-11-30: loaded in the browser (not in legacy), see use-student-data.tsx. */
export function StudentHomeClient() {
  const { t } = useShell();
  const { data, gate } = usePageData<Dashboard>(
    "/student/home",
    {},
    "your dashboard",
  );
  // not in legacy (2026-11-29): the "Coming up" strip; the page still renders without it.
  const extra = useBrowserData<StudentAssignment[]>("/student/assignments");
  if (gate || extra.loading)
    return (
      gate ?? (
        <div
          className="h-96 animate-pulse rounded-2xl bg-card ring-1 ring-line"
          aria-busy="true"
          aria-label="Loading"
        />
      )
    );
  if (!data) return null;
  const coming = comingUp(extra.data ?? []);
  const {
    student,
    stats,
    performance: perf,
    continue_learning,
    subjects,
    upcoming_quizzes,
  } = data;
  const resume = continue_learning[0];

  return (
    <div className="space-y-6">
      <PageHero
        eyebrow={
          [student.grade && `Grade ${student.grade}`, student.school]
            .filter(Boolean)
            .join(" · ") || "Dashboard"
        }
        title={`Hi, ${student.name.split(" ")[0]} 👋`}
        subtitle={
          stats.lessons_completed
            ? `You've finished ${stats.lessons_completed} of ${plural(stats.lessons_total, "lesson")}. Keep the momentum going!`
            : "Start your first lesson today and build a learning streak."
        }
        chips={[
          { label: `Level ${stats.level}`, tone: "brand" },
          {
            label: stats.streak_days
              ? `🔥 ${plural(stats.streak_days, "day")} streak`
              : "No streak yet",
            tone: stats.streak_days ? "success" : "outline",
          },
          ...(stats.lessons_today
            ? [
                {
                  label: `${plural(stats.lessons_today, "lesson")} today`,
                  tone: "neutral" as const,
                },
              ]
            : []),
        ]}
        actions={
          <>
            <Link href="/app/ai-tutor" className={heroSecondary}>
              🤖 Ask AI tutor
            </Link>
            {resume ? (
              <Link
                href={`/app/lessons/${resume.lesson_slug ?? resume.lesson_id}`}
                className={heroPrimary}
              >
                ▶ Resume learning
              </Link>
            ) : (
              <Link href="/app/subjects" className={heroPrimary}>
                Start learning →
              </Link>
            )}
          </>
        }
        stats={[
          {
            label: "Streak",
            value: `${stats.streak_days} 🔥`,
            hint: stats.streak_days === 1 ? "day in a row" : "days in a row",
          },
          {
            label: "XP",
            value: stats.xp.toLocaleString("en-IN"),
            hint: (
              <span className="mt-1 flex items-center gap-2">
                <Meter
                  value={stats.level_percent}
                  color="var(--success)"
                  label={`Level ${stats.level} progress`}
                  className="h-1 max-w-24"
                />
                <span className="shrink-0">
                  {stats.xp_to_next} XP to level {stats.level + 1}
                </span>
              </span>
            ),
          },
          {
            label: "Lessons",
            value: `${stats.lessons_completed}/${stats.lessons_total}`,
            hint: `${stats.completion_percent}% complete`,
          },
          {
            label: "Average score",
            value: `${perf.overall_score}%`,
            hint: `${perf.tests_passed}/${perf.tests_total} tests passed`,
          },
        ]}
        aside={
          <ProgressRing
            value={stats.completion_percent}
            label="Course complete"
            size={76}
          />
        }
      />

      {coming.length > 0 && (
        <section
          aria-label="Coming up"
          className="flex flex-wrap items-center gap-2 rounded-2xl bg-card p-3 shadow-card ring-1 ring-line"
        >
          <span className="px-2 text-xs font-semibold uppercase tracking-[0.12em] text-ink-3">
            Coming up
          </span>
          {coming.map((c) => (
            <Link
              key={c.key}
              href={c.href}
              className={`inline-flex min-w-0 items-center gap-2 rounded-xl px-3 py-1.5 text-sm ring-1 ring-inset transition hover:bg-page ${c.late ? "ring-danger/30" : "ring-line"}`}
            >
              <span aria-hidden>{c.icon}</span>
              <span className="truncate font-medium text-ink">{c.title}</span>
              <span
                className={`shrink-0 text-xs ${c.late ? "font-medium text-danger" : "text-ink-3"}`}
              >
                {c.when}
              </span>
            </Link>
          ))}
          <Link
            href="/app/planner"
            className="ml-auto px-2 text-sm font-medium text-primary-dark hover:underline"
          >
            Planner →
          </Link>
        </section>
      )}

      <div className="grid gap-6 [&>*]:min-w-0 lg:grid-cols-[1.6fr_1fr] lg:items-start">
        <Panel
          title={t("Continue Learning")}
          subtitle={
            continue_learning.length
              ? `${plural(continue_learning.length, "lesson")} in progress`
              : undefined
          }
          flush
        >
          {resume ? (
            <ContinueLearning items={continue_learning} />
          ) : (
            <EmptyState
              icon="▶️"
              title="Nothing in progress yet"
              hint="Start a lesson and it will show up here."
              action={
                <Link href="/app/subjects" className={heroPrimary}>
                  Browse subjects
                </Link>
              }
            />
          )}
        </Panel>

        <Panel
          title={t("Upcoming Tests")}
          subtitle={
            upcoming_quizzes.length
              ? plural(upcoming_quizzes.length, "test", "tests") + " to take"
              : undefined
          }
          action={
            upcoming_quizzes.length ? (
              <Link
                href="/app/tests"
                className="text-sm font-medium text-primary-dark hover:underline"
              >
                All →
              </Link>
            ) : undefined
          }
          flush
        >
          {upcoming_quizzes.length ? (
            <ul className="divide-y divide-line">
              {upcoming_quizzes.map((q) => (
                <li key={q.id} className={rowClass}>
                  <span
                    aria-hidden
                    className="grid size-9 shrink-0 place-items-center rounded-lg bg-primary-light text-primary-dark ring-1 ring-line"
                  >
                    <Icon d={QUIZ} />
                  </span>
                  <div className="min-w-0 flex-1">
                    <Link
                      href={`/app/tests/${q.slug ?? q.id}`}
                      className={`${rowLinkClass} text-sm`}
                    >
                      {q.title}
                    </Link>
                    <p className="text-xs text-ink-3">
                      {[
                        q.subject,
                        plural(q.questions_count, "question"),
                        `${q.duration_min} min`,
                      ]
                        .filter(Boolean)
                        .join(" · ")}
                    </p>
                  </div>
                  <RowArrow />
                </li>
              ))}
            </ul>
          ) : (
            <EmptyState
              icon="🎉"
              title="No pending tests"
              hint="You're all caught up. Nice work!"
            />
          )}
        </Panel>
      </div>

      <PerformanceOverview data={data} />

      <section aria-labelledby="your-subjects">
        {/* Legacy home.blade.php: "Your Subjects" with a "See all →" link. */}
        <div className="mb-3 flex items-baseline justify-between gap-3">
          <div>
            <h2 id="your-subjects" className="text-base font-semibold text-ink">
              {t("Your Subjects")}
            </h2>
            <p className="text-xs text-ink-3">
              {plural(stats.subjects_count, "subject")} ·{" "}
              {stats.completion_percent}% of lessons complete
            </p>
          </div>
          <Link
            href="/app/subjects"
            className="text-sm font-medium text-primary-dark hover:underline"
          >
            {t("See all")} →
          </Link>
        </div>
        <SubjectGrid subjects={subjects} />
      </section>
    </div>
  );
}

/** not in legacy (2026-11-29): the next assignments due, late first (module-level so render stays pure). */
function comingUp(assignments: StudentAssignment[]) {
  const now = Date.now();
  const fmt = (iso: string) =>
    new Intl.DateTimeFormat("en-IN", {
      day: "numeric",
      month: "short",
      timeZone: "Asia/Kolkata",
    }).format(new Date(iso));
  return assignments
    .filter((a) => !a.submission && a.due_date)
    .map((a) => {
      const late = new Date(a.due_date!).getTime() < now;
      return {
        key: `a${a.id}`,
        icon: "📝",
        title: a.title,
        href: `/app/assignments/${a.slug ?? a.id}`,
        at: a.due_date!,
        late,
        when: late
          ? `overdue · ${fmt(a.due_date!)}`
          : `due ${fmt(a.due_date!)}`,
      };
    })
    .sort((x, y) => Number(y.late) - Number(x.late) || x.at.localeCompare(y.at))
    .slice(0, 3);
}
