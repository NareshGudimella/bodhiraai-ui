"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useEffect } from "react";
import { ProgressRing } from "@/components/charts/ProgressRing";
import {
  PageHero,
  Panel,
  StatusPill,
  Trail,
  heroPrimary,
  heroSecondary,
} from "@/components/kit";
import { buttonClass, secondaryButtonClass } from "@/components/ui";
import { answerText, givenAnswers, optionParts } from "@/lib/student-answers";
import type { AttemptResult } from "@/lib/student-api";
import { usePageData } from "@/components/browser-page";
import { plural } from "../../parts";

/** 2026-11-30: loaded in the browser (not in legacy). */
export function AttemptResultClient() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const { data: a, gate } = usePageData<AttemptResult>(
    `/student/tests/attempts/${encodeURIComponent(id)}`,
    {},
    "this result",
  );
  const publicId = a?.public_id;
  // Old numeric links go to the public id URL (lib/canonical.ts did this on the server).
  useEffect(() => {
    if (publicId && /^\d+$/.test(id))
      router.replace(`/app/tests/results/${encodeURIComponent(publicId)}`);
  }, [publicId, id, router]);
  if (gate || !a) return gate;
  const subjectId = a.quiz.subject?.url_slug ?? a.quiz.subject?.id;

  const correctCount = a.answers.filter((x) => x.is_correct).length;
  const tone = a.passed ? "var(--success)" : "var(--primary-dark)";

  return (
    <div className="space-y-6">
      <Trail
        items={[
          { href: "/app/tests", label: "Tests" },
          { label: a.quiz.title },
          { label: "Result" },
        ]}
      />
      <PageHero
        accent={tone}
        icon={a.passed ? "🏆" : "📊"}
        eyebrow={
          [a.quiz.subject?.name, a.quiz.chapter?.title]
            .filter(Boolean)
            .join(" · ") || "Test result"
        }
        title={
          a.passed ? "You passed. Great work!" : "Almost there. Keep going!"
        }
        subtitle={
          a.passed
            ? a.quiz.title
            : `${a.quiz.title}: you need ${a.quiz.pass_marks}/${a.total_marks} to pass. Review the answers below.`
        }
        chips={[
          {
            label: a.passed ? "Passed" : "Not passed yet",
            tone: a.passed ? "success" : "warning",
          },
        ]}
        actions={
          <>
            <Link
              href={`/app/tests/${a.quiz.slug ?? a.quiz.id}`}
              className={heroSecondary}
            >
              🔁 Try again
            </Link>
            {subjectId && (
              <Link href={`/app/subjects/${subjectId}`} className={heroPrimary}>
                Back to {a.quiz.subject?.name}
              </Link>
            )}
          </>
        }
        stats={[
          {
            label: "Score",
            value: `${a.score}/${a.total_marks}`,
            hint: `pass mark ${a.quiz.pass_marks}`,
          },
          {
            label: "Correct",
            value: `${correctCount}/${a.answers.length}`,
            hint: "questions",
          },
          { label: "Result", value: a.passed ? "Pass" : "Retry" },
        ]}
        aside={
          <ProgressRing
            value={a.percent}
            label="Your score"
            size={84}
            color={tone}
          />
        }
      />

      <Panel
        title="Answers"
        subtitle={`${plural(correctCount, "correct answer")} · ${plural(a.answers.length - correctCount, "to review", "to review")}`}
        flush
      >
        <ol className="divide-y divide-line">
          {a.answers.map((ans, i) => {
            const given = givenAnswers(ans.answer);
            const correct = (ans.correct_answer ?? []).map(String);
            const options = ans.options ?? [];
            return (
              <li key={ans.question_id} className="px-5 py-5">
                <div className="mb-3 flex items-start gap-3">
                  <span
                    aria-hidden
                    className={`grid size-7 shrink-0 place-items-center rounded-lg text-xs font-bold tabular-nums ${ans.is_correct ? "bg-success/15 text-success" : "bg-danger-light text-danger"}`}
                  >
                    {i + 1}
                  </span>
                  <p className="min-w-0 flex-1 font-medium text-ink">
                    {ans.body}
                  </p>
                  <StatusPill tone={ans.is_correct ? "success" : "danger"}>
                    {ans.is_correct
                      ? `✓ ${ans.marks_awarded}/${ans.marks}`
                      : `✗ 0/${ans.marks}`}
                  </StatusPill>
                </div>

                {options.length ? (
                  <ul className="space-y-1.5">
                    {options.map((opt) => {
                      const { key, text } = optionParts(opt);
                      const isCorrect = correct.includes(key);
                      const isGiven = given.includes(key);
                      return (
                        <li
                          key={key}
                          className={`flex items-center gap-2 rounded-lg border px-3 py-2 text-sm ${
                            isCorrect
                              ? "border-success/40 bg-success/10 text-ink"
                              : isGiven
                                ? "border-danger/40 bg-danger-light text-ink"
                                : "border-line text-ink-2"
                          }`}
                        >
                          <span className="font-semibold">{key}.</span>
                          <span className="min-w-0 flex-1">{text}</span>
                          {isCorrect ? (
                            <span className="text-xs font-bold text-success">
                              ✓ Correct
                            </span>
                          ) : isGiven ? (
                            <span className="text-xs font-bold text-danger">
                              Your answer
                            </span>
                          ) : null}
                        </li>
                      );
                    })}
                  </ul>
                ) : (
                  <p className="text-sm text-ink-2">
                    Your answer: <strong>{answerText(given, null)}</strong>
                    {!ans.is_correct && correct.length > 0 && (
                      <>
                        {" "}
                        · Correct:{" "}
                        <strong className="text-success">
                          {answerText(correct, null)}
                        </strong>
                      </>
                    )}
                  </p>
                )}
                {ans.explanation && (
                  <p className="mt-3 rounded-lg bg-primary-light/60 px-3 py-2 text-sm text-ink-2">
                    <b className="text-ink">💡 Explanation:</b>{" "}
                    {ans.explanation}
                  </p>
                )}
              </li>
            );
          })}
        </ol>
      </Panel>

      <div className="flex flex-wrap gap-3">
        <Link href="/app/tests" className={secondaryButtonClass}>
          ← Back to tests
        </Link>
        <Link
          href={`/app/tests/${a.quiz.slug ?? a.quiz.id}`}
          className={buttonClass}
        >
          🔁 Try again
        </Link>
      </div>
    </div>
  );
}
