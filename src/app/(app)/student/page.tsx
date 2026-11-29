import Link from "next/link";
import { ProgressRing } from "@/components/charts/ProgressRing";
import { EmptyState, PageHero, Panel, heroPrimary, heroSecondary, rowClass, rowLinkClass } from "@/components/kit";
import { getT } from "@/lib/i18n";
import { studentApi } from "@/lib/student-api";
import { ContinueLearning } from "./continue-learning";
import { Icon, Meter, RowArrow, plural } from "./parts";
import { PerformanceOverview } from "./performance";
import { SubjectGrid } from "./subjects/subject-grid";

const QUIZ = "M10 18a8 8 0 1 0 0-16 8 8 0 0 0 0 16Zm-2.2-10a2.3 2.3 0 0 1 4.4.9c0 1.5-2.2 1.9-2.2 3.1M10 14.5h.01";

export default async function StudentHome() {
  const [data, t] = await Promise.all([studentApi.home(), getT()]);
  const { student, stats, performance: perf, continue_learning, subjects, upcoming_quizzes } = data;
  const resume = continue_learning[0];

  return (
    <div className="space-y-6">
      <PageHero
        eyebrow={[student.grade && `Grade ${student.grade}`, student.school].filter(Boolean).join(" · ") || "Dashboard"}
        title={`Hi, ${student.name.split(" ")[0]} 👋`}
        subtitle={
          stats.lessons_completed
            ? `You've finished ${stats.lessons_completed} of ${plural(stats.lessons_total, "lesson")}. Keep the momentum going!`
            : "Start your first lesson today and build a learning streak."
        }
        chips={[
          { label: `Level ${stats.level}`, tone: "brand" },
          { label: stats.streak_days ? `🔥 ${plural(stats.streak_days, "day")} streak` : "No streak yet", tone: stats.streak_days ? "success" : "outline" },
          ...(stats.lessons_today ? [{ label: `${plural(stats.lessons_today, "lesson")} today`, tone: "neutral" as const }] : []),
        ]}
        actions={
          <>
            <Link href="/ai-tutor" className={heroSecondary}>🤖 Ask AI tutor</Link>
            {resume ? (
              <Link href={`/lessons/${resume.lesson_slug ?? resume.lesson_id}`} className={heroPrimary}>▶ Resume learning</Link>
            ) : (
              <Link href="/subjects" className={heroPrimary}>Start learning →</Link>
            )}
          </>
        }
        stats={[
          { label: "Streak", value: `${stats.streak_days} 🔥`, hint: stats.streak_days === 1 ? "day in a row" : "days in a row" },
          {
            label: "XP",
            value: stats.xp.toLocaleString("en-IN"),
            hint: (
              <span className="mt-1 flex items-center gap-2">
                <Meter value={stats.level_percent} color="var(--success)" label={`Level ${stats.level} progress`} className="h-1 max-w-24" />
                <span className="shrink-0">{stats.xp_to_next} XP to level {stats.level + 1}</span>
              </span>
            ),
          },
          { label: "Lessons", value: `${stats.lessons_completed}/${stats.lessons_total}`, hint: `${stats.completion_percent}% complete` },
          { label: "Average score", value: `${perf.overall_score}%`, hint: `${perf.tests_passed}/${perf.tests_total} quizzes passed` },
        ]}
        aside={<ProgressRing value={stats.completion_percent} label="Course complete" size={76} />}
      />

      <div className="grid gap-6 [&>*]:min-w-0 lg:grid-cols-[1.6fr_1fr] lg:items-start">
        <Panel title={t("Continue Learning")} subtitle={continue_learning.length ? `${plural(continue_learning.length, "lesson")} in progress` : undefined} flush>
          {resume ? (
            <ContinueLearning items={continue_learning} />
          ) : (
            <EmptyState icon="▶️" title="Nothing in progress yet" hint="Start a lesson and it will show up here." action={<Link href="/subjects" className={heroPrimary}>Browse subjects</Link>} />
          )}
        </Panel>

        <Panel
          title={t("Upcoming Quizzes")}
          subtitle={upcoming_quizzes.length ? plural(upcoming_quizzes.length, "quiz", "quizzes") + " to take" : undefined}
          action={upcoming_quizzes.length ? <Link href="/quizzes" className="text-sm font-medium text-primary-dark hover:underline">All →</Link> : undefined}
          flush
        >
          {upcoming_quizzes.length ? (
            <ul className="divide-y divide-line">
              {upcoming_quizzes.map((q) => (
                <li key={q.id} className={rowClass}>
                  <span aria-hidden className="grid size-9 shrink-0 place-items-center rounded-lg bg-primary-light text-primary-dark ring-1 ring-line">
                    <Icon d={QUIZ} />
                  </span>
                  <div className="min-w-0 flex-1">
                    <Link href={`/quizzes/${q.slug ?? q.id}`} className={`${rowLinkClass} text-sm`}>{q.title}</Link>
                    <p className="text-xs text-ink-3">
                      {[q.subject, plural(q.questions_count, "question"), `${q.duration_min} min`].filter(Boolean).join(" · ")}
                    </p>
                  </div>
                  <RowArrow />
                </li>
              ))}
            </ul>
          ) : (
            <EmptyState icon="🎉" title="No pending quizzes" hint="You're all caught up. Nice work!" />
          )}
        </Panel>
      </div>

      <PerformanceOverview data={data} />

      <section aria-labelledby="your-subjects">
        {/* Legacy home.blade.php: "Your Subjects" with a "See all →" link. */}
        <div className="mb-3 flex items-baseline justify-between gap-3">
          <div>
            <h2 id="your-subjects" className="text-base font-semibold text-ink">{t("Your Subjects")}</h2>
            <p className="text-xs text-ink-3">{plural(stats.subjects_count, "subject")} · {stats.completion_percent}% of lessons complete</p>
          </div>
          <Link href="/subjects" className="text-sm font-medium text-primary-dark hover:underline">
            {t("See all")} →
          </Link>
        </div>
        <SubjectGrid subjects={subjects} />
      </section>
    </div>
  );
}
