import Link from "next/link";
import { StatusPill, heroPrimary, heroSecondary } from "@/components/kit";
import type { QuizState } from "@/lib/student-api";
import { plural } from "./parts";

/** 2026-11-30: split from chapter-quiz.tsx so the browser-loaded chapter page can use it (t comes from useShell()).
 * Quiz call-to-action: locked until every lesson is complete (legacy lessons.blade.php). */
export function ChapterQuizView({
  state,
  t,
}: {
  state: QuizState;
  t: (key: string) => string;
}) {
  const { quiz, attempt, all_completed } = state;
  if (!quiz) return null;
  const open = all_completed || !!attempt;

  const percent =
    attempt && attempt.total_marks > 0
      ? Math.round((attempt.score / attempt.total_marks) * 100)
      : 0;
  return (
    <section
      aria-label="Chapter test"
      className={`relative overflow-hidden rounded-2xl p-5 ${open ? "bg-card shadow-card ring-1 ring-line" : "border border-dashed border-line bg-page"}`}
    >
      {open && (
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 bg-[linear-gradient(120deg,color-mix(in_srgb,var(--primary)_14%,transparent),transparent_60%)]"
        />
      )}
      <div className="relative flex flex-wrap items-center gap-4">
        <span
          aria-hidden
          className={`grid size-12 shrink-0 place-items-center rounded-2xl text-2xl ring-1 ring-line ${open ? "bg-primary-light" : "bg-card grayscale"}`}
        >
          {attempt
            ? attempt.passed
              ? "🏆"
              : "📊"
            : all_completed
              ? "📝"
              : "🔒"}
        </span>
        <div className="min-w-0 flex-1 basis-56">
          <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-ink-3">
            Chapter test
          </p>
          <p className="font-semibold text-ink">{quiz.title}</p>
          <p className="text-sm text-ink-2">
            {attempt
              ? `You scored ${attempt.score}/${attempt.total_marks} (${percent}%)`
              : all_completed
                ? `${plural(quiz.questions_count, "question")} · ${quiz.duration_min} min`
                : "Finish every lesson in this chapter to unlock the test."}
          </p>
        </div>
        {attempt && (
          <StatusPill tone={attempt.passed ? "success" : "warning"}>
            {attempt.passed ? "Passed" : "Not passed yet"}
          </StatusPill>
        )}
        {attempt ? (
          <Link
            href={`/app/tests/results/${attempt.public_id ?? attempt.id}`}
            className={heroSecondary}
          >
            View result
          </Link>
        ) : all_completed ? (
          <Link
            href={`/app/tests/${quiz.slug ?? quiz.id}`}
            className={heroPrimary}
          >
            {t("Take Test")} →
          </Link>
        ) : (
          <StatusPill tone="neutral">Locked</StatusPill>
        )}
      </div>
    </section>
  );
}
