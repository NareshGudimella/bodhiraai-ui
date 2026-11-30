"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { EmptyState, PageHero, Panel, StatusPill } from "@/components/kit";
import { UiIcon } from "@/components/ui-icon";
import { PageSkeleton } from "@/components/browser-page";
import { useShell } from "@/components/client-shell";
import { usePageData } from "@/components/browser-page";
import type {
  Dashboard,
  NextLesson,
  QuizSummary,
  StudentAssignment,
} from "@/lib/student-api";
import { useBrowserData } from "@/lib/use-browser-data";
import { isIndividual } from "../nav";

const DAY = 86_400_000;
const istDay = (d: Date) =>
  new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" }).format(d);
const dueText = (iso: string) =>
  new Intl.DateTimeFormat("en-IN", {
    weekday: "short",
    day: "numeric",
    month: "short",
    timeZone: "Asia/Kolkata",
  }).format(new Date(iso));
/** "overdue" | "soon" (next 7 days) | "later" | "none", by the day in India time (module-level so render stays pure). */
function due(at: string | null): "overdue" | "soon" | "later" | "none" {
  if (!at) return "none";
  const d = istDay(new Date(at));
  const now = new Date();
  if (d < istDay(now)) return "overdue";
  return d <= istDay(new Date(now.getTime() + 7 * DAY)) ? "soon" : "later";
}
const mins = (sec: number) =>
  sec >= 60 ? `${Math.round(sec / 60)} min` : null;

function Row({
  icon,
  href,
  title,
  sub,
  right,
  tone = "",
}: {
  icon: string;
  href: string;
  title: string;
  sub: string;
  right?: ReactNode;
  tone?: string;
}) {
  return (
    <li className="relative flex items-center gap-3 px-5 py-3 transition hover:bg-page">
      <span
        aria-hidden
        className={`grid size-10 shrink-0 place-items-center rounded-xl ring-1 ring-line ${tone || "bg-page"}`}
      >
        <UiIcon icon={icon} className="size-[18px]" />
      </span>
      <div className="min-w-0 flex-1">
        <Link
          href={href}
          className="font-medium text-ink after:absolute after:inset-0 hover:underline"
        >
          {title}
        </Link>
        <p className="truncate text-xs text-ink-3">{sub}</p>
      </div>
      {right}
    </li>
  );
}

/**
 * not in legacy (2026-11-29): what to do next, for every student. Lessons in progress, the next
 * lesson in each subject, quizzes not taken yet, and (school students) assignments to hand in.
 * 2026-11-30: loaded in the browser.
 */
export function PlannerClient() {
  const { user } = useShell();
  const school = !!user && !isIndividual(user);
  const homeQ = usePageData<Dashboard>("/student/home", {}, "your planner");
  // The three lists are optional: when one fails the page shows it empty, as the server version did.
  const nextQ = useBrowserData<NextLesson[]>("/student/next-lessons");
  const quizQ = useBrowserData<QuizSummary[]>("/student/tests");
  const asgQ = useBrowserData<StudentAssignment[]>(
    school ? "/student/assignments" : null,
  );
  if (homeQ.gate || !homeQ.data) return homeQ.gate;
  if (!user || nextQ.loading || quizQ.loading || asgQ.loading)
    return <PageSkeleton />;
  const home = homeQ.data;
  const next = nextQ.data ?? [];
  const quizzes = quizQ.data ?? [];
  const assignments = asgQ.data ?? [];
  const going = home.continue_learning;
  const todo = assignments
    .filter((a) => !a.submission)
    .sort((x, y) => (x.due_date ?? "9999").localeCompare(y.due_date ?? "9999"));
  const overdue = todo.filter((a) => due(a.due_date) === "overdue").length;
  const nothing =
    !going.length && !next.length && !quizzes.length && !todo.length;

  return (
    <div className="space-y-6">
      <PageHero
        eyebrow="Planner"
        title="What to do next"
        subtitle="Pick up where you left off, start the next lesson, take a test, or hand in your work."
        icon="🗓️"
        stats={[
          {
            label: "In progress",
            value: going.length,
            hint: going.length ? "lessons started" : "nothing started",
          },
          {
            label: "Up next",
            value: next.length,
            hint: "new lessons, one per subject",
          },
          { label: "Tests to take", value: quizzes.length },
          ...(school
            ? [
                {
                  label: "To hand in",
                  value: todo.length,
                  hint: overdue ? `${overdue} overdue` : "assignments",
                },
              ]
            : []),
        ]}
      />

      {nothing ? (
        <Panel>
          <EmptyState
            icon="🎉"
            title="You're all caught up"
            hint="New lessons, tests and assignments will show up here."
            action={
              <Link
                href="/app/subjects"
                className="text-sm font-semibold text-brand hover:underline"
              >
                Browse subjects →
              </Link>
            }
          />
        </Panel>
      ) : (
        <div className="grid gap-6 [&>*]:min-w-0 xl:grid-cols-2">
          {school && todo.length > 0 && (
            <Panel
              title="Assignments to hand in"
              subtitle={
                overdue
                  ? `${overdue} overdue · hand those in first`
                  : "In due-date order"
              }
              flush
              className="xl:col-span-2"
            >
              <ul className="divide-y divide-line">
                {todo.map((a) => {
                  const d = due(a.due_date);
                  return (
                    <Row
                      key={a.id}
                      icon="📝"
                      href={`/app/assignments/${a.slug ?? a.id}`}
                      title={a.title}
                      sub={[a.subject, a.class].filter(Boolean).join(" · ")}
                      right={
                        <>
                          <span
                            className={`shrink-0 text-xs ${d === "overdue" ? "font-medium text-danger" : "text-ink-2"}`}
                          >
                            {a.due_date
                              ? `Due ${dueText(a.due_date)}`
                              : "No due date"}
                          </span>
                          <StatusPill
                            tone={
                              d === "overdue"
                                ? "danger"
                                : d === "soon"
                                  ? "warning"
                                  : "neutral"
                            }
                          >
                            {d === "overdue"
                              ? "Overdue"
                              : d === "soon"
                                ? "This week"
                                : "To hand in"}
                          </StatusPill>
                        </>
                      }
                    />
                  );
                })}
              </ul>
            </Panel>
          )}

          <Panel
            title="Continue learning"
            subtitle="Lessons you've started"
            flush
          >
            {going.length ? (
              <ul className="divide-y divide-line">
                {going.map((l) => (
                  <Row
                    key={l.lesson_id}
                    icon={l.type === "pdf" ? "📄" : "▶️"}
                    tone="bg-primary-light"
                    href={`/app/lessons/${l.lesson_slug ?? l.lesson_id}`}
                    title={l.title}
                    sub={[l.subject, l.chapter].filter(Boolean).join(" · ")}
                    right={
                      <span className="w-24 shrink-0">
                        <span className="block text-right text-xs tabular-nums text-ink-2">
                          {l.progress_percent}%
                        </span>
                        <span
                          aria-hidden
                          className="mt-1 block h-1.5 overflow-hidden rounded-full bg-line/70"
                        >
                          <span
                            className="block h-full rounded-full bg-primary-dark"
                            style={{ width: `${l.progress_percent}%` }}
                          />
                        </span>
                      </span>
                    }
                  />
                ))}
              </ul>
            ) : (
              <p className="px-5 py-6 text-center text-sm text-ink-3">
                Nothing in progress. Start one of the lessons on the right.
              </p>
            )}
          </Panel>

          <Panel
            title="Up next"
            subtitle="The next new lesson in each subject"
            flush
          >
            {next.length ? (
              <ul className="divide-y divide-line">
                {next.map((l) => (
                  <Row
                    key={l.lesson_id}
                    icon={l.type === "pdf" ? "📄" : "🎬"}
                    href={`/app/lessons/${l.lesson_slug ?? l.lesson_id}`}
                    title={l.title}
                    sub={[
                      `${l.subject_icon ?? "📘"} ${l.subject}`,
                      l.chapter,
                      mins(l.duration_sec),
                    ]
                      .filter(Boolean)
                      .join(" · ")}
                    right={<StatusPill tone="neutral">New</StatusPill>}
                  />
                ))}
              </ul>
            ) : (
              <p className="px-5 py-6 text-center text-sm text-ink-3">
                You&apos;ve opened every lesson. 🎉
              </p>
            )}
          </Panel>

          <Panel
            title="Tests to take"
            subtitle={
              quizzes.length ? "Tests you haven't attempted yet" : undefined
            }
            flush
            className="xl:col-span-2"
          >
            {quizzes.length ? (
              <ul className="divide-y divide-line">
                {quizzes.map((q) => (
                  <Row
                    key={q.id}
                    icon="❓"
                    href={`/app/tests/${q.slug ?? q.id}`}
                    title={q.title}
                    sub={[
                      q.subject,
                      q.chapter,
                      `${q.questions_count} questions`,
                      `${q.duration_min} min`,
                    ]
                      .filter(Boolean)
                      .join(" · ")}
                    right={<StatusPill tone="warning">Not taken</StatusPill>}
                  />
                ))}
              </ul>
            ) : (
              <p className="px-5 py-6 text-center text-sm text-ink-3">
                No tests waiting. Nice work!
              </p>
            )}
          </Panel>
        </div>
      )}
    </div>
  );
}
