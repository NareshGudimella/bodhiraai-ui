"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState, useTransition } from "react";
import { buttonClass, secondaryButtonClass } from "@/components/ui";
import { startQuiz, submitQuiz, type Celebration } from "@/lib/student-actions";
import type { Question, Quiz } from "@/lib/student-api";

const optionKey = (o: NonNullable<Question["options"]>[number]) => o.key ?? o.value ?? o.text ?? "";

export function QuizRunner({ quiz }: { quiz: Quiz }) {
  const router = useRouter();
  const [attempt, setAttempt] = useState<{ id: number; questions: Question[] } | null>(null);
  const [answers, setAnswers] = useState<Record<number, string>>({});
  const [remaining, setRemaining] = useState(quiz.duration_min * 60);
  const [error, setError] = useState<string | null>(null);
  const [celebration, setCelebration] = useState<{ attemptId: string | number; data: Celebration } | null>(null);
  const [pending, startTransition] = useTransition();
  const submitted = useRef(false);

  const submit = useCallback(() => {
    if (!attempt || submitted.current) return;
    submitted.current = true;
    startTransition(async () => {
      const result = await submitQuiz(attempt.id, answers);
      if (!result.ok) {
        submitted.current = false;
        setError(result.message);
        return;
      }
      if (result.celebration) setCelebration({ attemptId: result.attemptId, data: result.celebration });
      else router.push(`/app/tests/results/${result.attemptId}`);
    });
  }, [attempt, answers, router]);

  // Countdown from the full duration on each visit, like the legacy quiz page; auto-submits at 0.
  useEffect(() => {
    if (!attempt) return;
    const id = setInterval(() => setRemaining((r) => Math.max(0, r - 1)), 1000);
    return () => clearInterval(id);
  }, [attempt]);

  useEffect(() => {
    if (attempt && remaining === 0) submit();
  }, [attempt, remaining, submit]);

  // Warn before leaving an unfinished attempt.
  useEffect(() => {
    if (!attempt || celebration) return;
    const warn = (e: BeforeUnloadEvent) => {
      if (!submitted.current) e.preventDefault();
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [attempt, celebration]);

  function begin() {
    setError(null);
    startTransition(async () => {
      try {
        const { attempt: a, quiz: q } = await startQuiz(quiz.id);
        setAttempt({ id: a.id, questions: q.questions ?? [] });
      } catch {
        setError("Could not start the test. Try again.");
      }
    });
  }

  if (celebration) return <CelebrationPanel {...celebration} />;

  if (!attempt) {
    const count = quiz.questions?.length ?? 0;
    return (
      <section className="relative overflow-hidden rounded-2xl bg-card shadow-card ring-1 ring-line">
        <div aria-hidden className="pointer-events-none absolute inset-0 bg-[linear-gradient(120deg,color-mix(in_srgb,var(--primary)_16%,transparent),transparent_60%)]" />
        <div className="relative p-6 sm:p-8">
          <span aria-hidden className="grid size-14 place-items-center rounded-2xl bg-primary-light text-3xl ring-1 ring-line">📝</span>
          <p className="mt-4 text-lg font-semibold tracking-tight text-ink">Ready when you are</p>
          {quiz.description && <p className="mt-1 text-sm leading-relaxed text-ink-2">{quiz.description}</p>}
          <dl className="mt-5 grid grid-cols-3 overflow-hidden rounded-xl ring-1 ring-line">
            {[
              ["Questions", count],
              ["Minutes", quiz.duration_min],
              ["Pass mark", `${quiz.pass_marks}/${quiz.total_marks}`],
            ].map(([label, value], i) => (
              <div key={label} className={`bg-card/70 px-3 py-3 text-center ${i ? "border-l border-line" : ""}`}>
                <dt className="text-[11px] font-medium text-ink-3">{label}</dt>
                <dd className="text-xl font-semibold tabular-nums tracking-tight text-ink">{value}</dd>
              </div>
            ))}
          </dl>
          <ul className="mt-5 space-y-1.5 text-sm text-ink-2">
            <li>⏱ The timer starts when you begin and the test submits itself when time runs out.</li>
            <li>✅ Answer every question to submit.</li>
          </ul>
          {error && <p role="alert" className="mt-4 rounded-lg bg-danger-light px-3 py-2 text-sm text-danger">{error}</p>}
          <button type="button" onClick={begin} disabled={pending} className={`${buttonClass} mt-6 w-full py-3 text-base sm:w-auto sm:px-8`}>
            {pending ? "Starting…" : "Start test →"}
          </button>
        </div>
      </section>
    );
  }

  const answered = Object.keys(answers).length;
  const total = attempt.questions.length;
  const mm = String(Math.floor(remaining / 60)).padStart(2, "0");
  const ss = String(remaining % 60).padStart(2, "0");
  const pct = total ? Math.round((answered / total) * 100) : 0;

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        submit();
      }}
    >
      <div className="sticky top-2 z-10 mb-5 rounded-2xl bg-card/95 px-4 py-3 shadow-card ring-1 ring-line backdrop-blur">
        <div className="flex items-center justify-between gap-3">
          <span className="text-sm text-ink-2">
            <b className="tabular-nums text-ink">{answered}</b>/{total} answered
          </span>
          <span
            role="timer"
            aria-label="Time remaining"
            className={`rounded-lg px-3 py-1 font-mono text-lg font-bold tabular-nums ${remaining <= 60 ? "animate-pulse bg-danger-light text-danger" : "bg-brand text-on-brand"}`}
          >
            ⏱ {mm}:{ss}
          </span>
        </div>
        <div role="progressbar" aria-label="Questions answered" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} className="mt-2 h-1.5 overflow-hidden rounded-full bg-line/70">
          <div className="h-full rounded-full bg-success transition-[width]" style={{ width: `${pct}%` }} />
        </div>
      </div>

      <ol className="space-y-4">
        {attempt.questions.map((q, i) => {
          const done = answers[q.id] !== undefined;
          return (
            <li key={q.id} className="rounded-2xl bg-card p-5 shadow-card ring-1 ring-line sm:p-6">
              <fieldset>
                <legend className="mb-2 flex w-full items-center gap-2 text-xs font-semibold uppercase tracking-wide text-ink-3">
                  <span className={`grid size-6 place-items-center rounded-md text-[11px] tabular-nums ${done ? "bg-success/15 text-success" : "bg-primary-light text-primary-dark"}`}>{i + 1}</span>
                  Question {i + 1} of {total} · {q.marks} {q.marks === 1 ? "mark" : "marks"}
                </legend>
                <p className="mb-4 text-[15px] font-medium leading-relaxed text-ink">{q.body}</p>
                <div className="space-y-2">
                  {(q.options ?? []).map((o) => {
                    const key = optionKey(o);
                    return (
                      <label
                        key={key}
                        className="group flex cursor-pointer items-center gap-3 rounded-xl border border-line px-3 py-3 text-sm transition hover:border-primary/60 hover:bg-primary-light/50 has-checked:border-primary has-checked:bg-primary-light has-checked:ring-1 has-checked:ring-primary has-focus-visible:ring-2 has-focus-visible:ring-primary"
                      >
                        <input
                          type="radio"
                          name={`q-${q.id}`}
                          value={key}
                          checked={answers[q.id] === key}
                          onChange={() => setAnswers((a) => ({ ...a, [q.id]: key }))}
                          className="sr-only"
                        />
                        <span className="flex size-7 shrink-0 items-center justify-center rounded-lg bg-card text-xs font-bold text-brand ring-1 ring-line transition group-has-checked:bg-brand group-has-checked:text-on-brand group-has-checked:ring-brand">
                          {key}
                        </span>
                        <span className="text-ink">{o.text ?? key}</span>
                      </label>
                    );
                  })}
                </div>
              </fieldset>
            </li>
          );
        })}
      </ol>

      {error && <p role="alert" className="mt-4 rounded-lg bg-danger-light px-3 py-2 text-sm text-danger">{error}</p>}
      <div className="mt-6 flex flex-wrap items-center gap-3 rounded-2xl bg-card p-4 shadow-card ring-1 ring-line">
        <button type="submit" disabled={pending || answered < total} className={`${buttonClass} py-2.5 sm:px-6`}>
          {pending ? "Submitting…" : "Submit test →"}
        </button>
        <span className="text-sm text-ink-3">
          {answered < total ? `Answer ${total - answered} more ${total - answered === 1 ? "question" : "questions"} to submit.` : "All answered. Ready to submit!"}
        </span>
      </div>
    </form>
  );
}

const TIER_STYLE: Record<string, string> = {
  bronze: "from-[#F6D9B8] via-[#CD7F32] to-[#8C5A24]",
  silver: "from-[#F4F7FA] via-[#AEB8C2] to-[#7D8893]",
  gold: "from-[#FFF1C9] via-[#F5C84B] to-[#C9982E]",
  platinum: "from-[#EAFBFF] via-[#B9F2FF] to-[#6DD5FA]",
};

/** Newly earned badges after a passed quiz (legacy partials/badge-celebration). */
function CelebrationPanel({ attemptId, data }: { attemptId: string | number; data: Celebration }) {
  return (
    <section className="relative overflow-hidden rounded-2xl bg-card px-6 py-10 text-center shadow-card ring-1 ring-line">
      <div aria-hidden className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_0%,color-mix(in_srgb,var(--primary)_28%,transparent),transparent_65%)]" />
      <div className="relative">
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-primary-dark">🎉 Badge unlocked</p>
        <div
          className={`mx-auto mt-5 flex size-28 items-center justify-center rounded-full bg-linear-to-br text-5xl shadow-lg ring-4 ring-card ${TIER_STYLE[data.headline.tier] ?? TIER_STYLE.bronze}`}
          aria-hidden
        >
          {data.headline.icon}
        </div>
        <h2 className="mt-5 text-2xl font-semibold tracking-tight text-ink">{data.headline.title}</h2>
        <p className="mx-auto mt-1 max-w-sm text-sm text-ink-2">{data.headline.desc}</p>
        <dl className="mx-auto mt-5 grid max-w-sm grid-cols-3 overflow-hidden rounded-xl ring-1 ring-line">
          {[
            ["Score", `${data.score_percent}%`],
            ["XP earned", `+${data.xp}`],
            ["Level", data.progress.level],
          ].map(([label, value], i) => (
            <div key={label} className={`bg-card px-3 py-2.5 ${i ? "border-l border-line" : ""}`}>
              <dt className="text-[11px] text-ink-3">{label}</dt>
              <dd className="text-lg font-semibold tabular-nums text-ink">{value}</dd>
            </div>
          ))}
        </dl>
        {data.badges.length > 1 && (
          <ul className="mt-4 flex flex-wrap justify-center gap-2">
            {data.badges.slice(1).map((b) => (
              <li key={b.key} className="rounded-full bg-primary-light px-3 py-1 text-sm text-ink ring-1 ring-line">
                {b.icon} {b.title}
              </li>
            ))}
          </ul>
        )}
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <Link href={`/app/tests/results/${attemptId}`} className={buttonClass}>
            See result
          </Link>
          <Link href="/app/badges" className={secondaryButtonClass}>
            My badges
          </Link>
        </div>
      </div>
    </section>
  );
}
