"use client";

import Link from "next/link";
import { UiIcon } from "@/components/ui-icon";
import { Donut } from "@/components/charts/Donut";
import { ProgressRing } from "@/components/charts/ProgressRing";
import { EmptyState, Panel, tintTile } from "@/components/kit";
import { useShell } from "@/components/client-shell";
import type { Dashboard } from "@/lib/student-api";
import { Meter, plural } from "./parts";

/** Legacy home.blade.php "Performance Overview": completion donut, subject scores, level, profile completion, achievements. */
export function PerformanceOverview({ data }: { data: Dashboard }) {
  const { stats, performance: perf, continue_learning } = data;
  const { t } = useShell();

  const total = stats.lessons_total;
  const done = stats.lessons_completed;
  const inProgress = Math.min(
    Math.max(0, total - done),
    continue_learning.length,
  );
  const notStarted = Math.max(0, total - done - inProgress);
  const pc = Math.max(0, Math.min(100, data.profile_completion_percent));

  // Achievements derived from real stats (legacy `$ach`).
  const ach: { icon: string; name: string; sub: string; xp: string }[] = [];
  if (stats.streak_days >= 7)
    ach.push({
      icon: "🏅",
      name: "Consistency King",
      sub: `${stats.streak_days} day streak`,
      xp: "+50 XP",
    });
  if (perf.overall_score >= 80)
    ach.push({
      icon: "🎯",
      name: "Subject Master",
      sub: `Top score ${perf.overall_score}%`,
      xp: "+40 XP",
    });
  if (stats.lessons_completed >= 5)
    ach.push({
      icon: "⚡",
      name: "Quick Learner",
      sub: `${stats.lessons_completed} lessons done`,
      xp: "+30 XP",
    });

  return (
    <div className="grid gap-6 [&>*]:min-w-0 lg:grid-cols-[2fr_1fr] lg:items-start">
      <Panel
        title={t("Performance Overview")}
        subtitle={`${plural(perf.quizzes_taken, "test", "tests")} taken · ${perf.tests_passed}/${perf.tests_total} passed`}
      >
        <div className="grid gap-8 [&>*]:min-w-0 md:grid-cols-2">
          <div>
            <h3 className="mb-4 text-xs font-semibold uppercase tracking-wide text-ink-3">
              Course completion
            </h3>
            {total ? (
              <Donut
                label="Lessons"
                centerLabel="lessons"
                size={136}
                slices={[
                  {
                    label: t("Completed"),
                    value: done,
                    color: "var(--success)",
                  },
                  {
                    label: "In progress",
                    value: inProgress,
                    color: "var(--primary)",
                  },
                  {
                    label: "Not started",
                    value: notStarted,
                    color: "var(--border)",
                  },
                ]}
              />
            ) : (
              <p className="text-sm text-ink-3">
                No lessons in your subjects yet.
              </p>
            )}
          </div>
          <div>
            <h3 className="mb-4 text-xs font-semibold uppercase tracking-wide text-ink-3">
              Subject-wise scores
            </h3>
            {perf.subject_scores.length ? (
              <ul className="space-y-3">
                {perf.subject_scores.map((s) => (
                  <li key={s.name} className="flex items-center gap-3">
                    <span
                      aria-hidden
                      className="grid size-8 shrink-0 place-items-center rounded-lg text-base"
                      style={tintTile(s.color)}
                    >
                      {s.icon}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="mb-1 flex items-baseline justify-between gap-2 text-sm">
                        <span className="truncate text-ink-2">{s.name}</span>
                        <span className="font-semibold tabular-nums text-ink">
                          {s.percent}%
                        </span>
                      </p>
                      <Meter
                        value={s.percent}
                        color={s.color || undefined}
                        label={`${s.name} score`}
                      />
                    </div>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-ink-3">
                Take a test to see your subject-wise scores here.
              </p>
            )}
          </div>
        </div>
      </Panel>

      <div className="space-y-6">
        <Panel title="Profile completion">
          <div className="flex items-center gap-5">
            <ProgressRing value={pc} label="Profile" size={84} />
            <div className="min-w-0">
              <p className="text-sm text-ink-2">
                {pc >= 100
                  ? "Your profile is complete."
                  : "Complete your profile to unlock more features."}
              </p>
              <Link
                href="/app/settings"
                className="mt-2 inline-block text-sm font-medium text-primary-dark hover:underline"
              >
                {pc >= 100 ? "Edit profile" : "Complete profile"} →
              </Link>
            </div>
          </div>
        </Panel>

        <Panel
          title="Recent achievements"
          action={
            ach.length ? (
              <Link
                href="/app/profile"
                className="text-sm font-medium text-primary-dark hover:underline"
              >
                View all →
              </Link>
            ) : undefined
          }
          flush
        >
          {ach.length ? (
            <ul className="divide-y divide-line">
              {ach.map((a) => (
                <li key={a.name} className="flex items-center gap-3 px-5 py-3">
                  <span
                    aria-hidden
                    className="grid size-10 place-items-center rounded-xl bg-primary-light text-ink-2 ring-1 ring-line"
                  >
                    <UiIcon icon={a.icon} className="size-[18px]" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-sm font-medium text-ink">
                      {a.name}
                    </span>
                    <span className="block text-xs text-ink-3">{a.sub}</span>
                  </span>
                  <span className="rounded-full bg-success/10 px-2 py-0.5 text-xs font-semibold text-success">
                    {a.xp}
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <EmptyState
              icon="🏆"
              title="Start your journey!"
              hint="Complete lessons & tests to earn badges."
            />
          )}
        </Panel>
      </div>
    </div>
  );
}
