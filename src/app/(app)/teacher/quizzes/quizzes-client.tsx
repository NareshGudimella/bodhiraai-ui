"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  EmptyState,
  PageHero,
  Panel,
  Segmented,
  StatusPill,
  rowClass,
  rowLinkClass,
} from "@/components/kit";
import { usePageData } from "@/components/browser-page";
import type { QuizRow } from "@/lib/teacher-api";
import { RowArrow, plural } from "../parts";

const TABS = [
  ["", "All"],
  ["published", "Published"],
  ["draft", "Drafts"],
] as const;

/** `?status=published|draft` filters the loaded list (not in legacy). 2026-11-30: loaded in the browser. */
export function QuizzesClient() {
  const statusParam = useSearchParams().get("status");
  const { data: quizzes, gate } = usePageData<QuizRow[]>(
    "/teacher/tests",
    {},
    "tests",
  );
  if (gate) return gate;
  if (!quizzes) return null;
  const status =
    statusParam === "published" || statusParam === "draft" ? statusParam : "";
  const count = (k: string) =>
    quizzes.filter((q) => !k || (k === "published") === q.is_published).length;
  const shown = quizzes.filter(
    (q) => !status || (status === "published") === q.is_published,
  );
  const attempts = quizzes.reduce((n, q) => n + q.attempts_count, 0);
  const questions = quizzes.reduce((n, q) => n + q.questions_count, 0);
  const empty = quizzes.filter((q) => q.questions_count === 0).length;

  return (
    <div className="space-y-6">
      <PageHero
        eyebrow="Teaching"
        title="Tests"
        subtitle="Tests you created, with attempt analytics."
        stats={[
          {
            label: "Tests",
            value: quizzes.length,
            hint: `${count("published")} published · ${count("draft")} draft`,
          },
          {
            label: "Questions",
            value: questions,
            hint: empty
              ? `${plural(empty, "test", "tests")} without questions`
              : "every test has questions",
          },
          {
            label: "Attempts",
            value: attempts,
            hint: quizzes.length
              ? `≈ ${(attempts / quizzes.length).toFixed(1)} per test`
              : "none yet",
          },
          {
            label: "Not attempted",
            value: quizzes.filter(
              (q) => q.is_published && q.attempts_count === 0,
            ).length,
            hint: "published, no attempts yet",
          },
        ]}
      />

      <Panel
        title="Your tests"
        subtitle="Open one for scores and pass rate."
        action={
          <Segmented
            label="Test status"
            items={TABS.map(([k, label]) => ({
              key: k || "all",
              href: k ? `/app/tests?status=${k}` : "/app/tests",
              on: status === k,
              label,
              count: count(k),
            }))}
          />
        }
        flush
      >
        {shown.length ? (
          <ul className="divide-y divide-line">
            {shown.map((q) => (
              <li key={q.id} className={rowClass}>
                <span
                  aria-hidden
                  className="grid size-10 shrink-0 place-items-center rounded-xl bg-primary-light text-lg ring-1 ring-line"
                >
                  ❓
                </span>
                <div className="min-w-0 flex-1">
                  <Link
                    href={`/app/tests/${q.slug ?? q.id}`}
                    className={rowLinkClass}
                  >
                    {q.title}
                  </Link>
                  <p className="mt-0.5 truncate text-xs text-ink-3">
                    {[q.subject, q.chapter].filter(Boolean).join(" · ") ||
                      "No subject"}
                  </p>
                  <p className="mt-1.5 flex flex-wrap gap-x-3 gap-y-1 text-xs text-ink-2">
                    <span
                      className={
                        q.questions_count ? "" : "font-medium text-warning"
                      }
                    >
                      {q.questions_count
                        ? plural(q.questions_count, "question")
                        : "No questions yet"}
                    </span>
                    <span>{plural(q.total_marks, "mark")}</span>
                    <span>{q.duration_min} min</span>
                    <span>
                      {q.attempts_count
                        ? plural(q.attempts_count, "attempt")
                        : "No attempts yet"}
                    </span>
                  </p>
                </div>
                <StatusPill tone={q.is_published ? "success" : "neutral"}>
                  {q.is_published ? "Published" : "Draft"}
                </StatusPill>
                <RowArrow />
              </li>
            ))}
          </ul>
        ) : (
          <EmptyState
            icon="❓"
            title={
              quizzes.length
                ? `No ${status === "draft" ? "draft" : "published"} tests`
                : "You haven't created any tests"
            }
            hint={quizzes.length ? "Try another tab." : undefined}
          />
        )}
      </Panel>
    </div>
  );
}
