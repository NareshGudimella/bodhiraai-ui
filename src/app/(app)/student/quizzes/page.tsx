import type { Metadata } from "next";
import Link from "next/link";
import { EmptyState, PageHero, Panel, Segmented, rowClass, rowLinkClass } from "@/components/kit";
import { studentApi } from "@/lib/student-api";
import { Icon, RowArrow, plural } from "../parts";

export const metadata: Metadata = { title: "Quizzes" };

const QUIZ = "M10 18a8 8 0 1 0 0-16 8 8 0 0 0 0 16Zm-2.2-10a2.3 2.3 0 0 1 4.4.9c0 1.5-2.2 1.9-2.2 3.1M10 14.5h.01";

/** Pending quizzes with legacy's subject filter (here in the URL: ?subject=). */
export default async function QuizzesPage({ searchParams }: PageProps<"/student/quizzes">) {
  const [quizzes, sp] = await Promise.all([studentApi.quizzes(), searchParams]);
  const subjects = [...new Set(quizzes.map((q) => q.subject).filter((s): s is string => !!s))];
  const subject = typeof sp.subject === "string" && subjects.includes(sp.subject) ? sp.subject : null;
  const shown = quizzes.filter((q) => !subject || q.subject === subject);
  const minutes = quizzes.reduce((n, q) => n + q.duration_min, 0);

  return (
    <div className="space-y-6">
      <PageHero
        eyebrow="Practice"
        title="Quizzes"
        subtitle="Quizzes you haven't attempted yet."
        stats={[
          { label: "To take", value: quizzes.length, hint: quizzes.length ? undefined : "all caught up" },
          { label: "Subjects", value: subjects.length },
          { label: "Total time", value: `${minutes} min` },
        ]}
      />

      {subjects.length > 0 && (
        <Segmented
          label="Filter by subject"
          items={[
            { key: "all", href: "/quizzes", on: !subject, label: "All quizzes", count: quizzes.length },
            ...subjects.map((s) => ({
              key: s,
              href: `/quizzes?${new URLSearchParams({ subject: s })}`,
              on: subject === s,
              label: s,
              count: quizzes.filter((q) => q.subject === s).length,
            })),
          ]}
        />
      )}

      <Panel title={subject ?? "All quizzes"} subtitle={quizzes.length ? plural(shown.length, "quiz", "quizzes") : undefined} flush>
        {shown.length ? (
          <ul className="divide-y divide-line">
            {shown.map((q) => (
              <li key={q.id} className={rowClass}>
                <span aria-hidden className="grid size-10 shrink-0 place-items-center rounded-xl bg-primary-light text-primary-dark ring-1 ring-line">
                  <Icon d={QUIZ} className="size-5" />
                </span>
                <div className="min-w-0 flex-1">
                  <Link href={`/quizzes/${q.slug ?? q.id}`} className={rowLinkClass}>{q.title}</Link>
                  {(q.subject || q.chapter) && <p className="text-xs text-ink-2">{[q.subject, q.chapter].filter(Boolean).join(" · ")}</p>}
                  <p className="mt-1.5 flex flex-wrap gap-x-3 gap-y-1 text-xs text-ink-3">
                    <span>{plural(q.questions_count, "question")}</span>
                    <span>⏱ {q.duration_min} min</span>
                    <span>⭐ {plural(q.total_marks, "mark")}</span>
                  </p>
                </div>
                <span className="hidden self-center rounded-lg bg-brand px-3 py-1.5 text-xs font-semibold text-on-brand sm:inline" aria-hidden>Start</span>
                <RowArrow />
              </li>
            ))}
          </ul>
        ) : (
          <EmptyState icon="🎉" title="You're all caught up" hint="No pending quizzes. New ones will appear here." action={<Link href="/subjects" className="text-sm font-medium text-primary-dark hover:underline">Keep learning →</Link>} />
        )}
      </Panel>
    </div>
  );
}
