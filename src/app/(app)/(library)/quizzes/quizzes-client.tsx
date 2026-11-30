"use client";

import { SearchField } from "@/components/list-tools";
import Form from "next/form";
import Link from "next/link";
import { ProgressRing } from "@/components/charts/ProgressRing";
import {
  EmptyState,
  PageHero,
  Segmented,
  StatusPill,
  heroPrimary,
  heroSecondary,
  tintTile,
} from "@/components/kit";
import { ModalButton } from "@/components/kit-dialog";
import { useSearchParams } from "next/navigation";
import { usePageData } from "@/components/browser-page";
import type { contentApi } from "@/lib/content-api";
import { NO_SUBJECT, quizPath } from "@/lib/quiz-path";
import { QuizForm } from "./quiz-form";

// 2026-11-30: loaded in the browser (not in legacy)
type Data = Awaited<ReturnType<typeof contentApi.quizzes>>;
const plural = (n: number, one: string, many = `${one}s`) =>
  `${n.toLocaleString("en-IN")} ${n === 1 ? one : many}`;
const STATUSES = [
  ["", "All"],
  ["published", "Published"],
  ["draft", "Drafts"],
] as const;
const AUTHORS = [
  ["", "Everyone"],
  ["mine", "Mine"],
  ["teachers", "Teachers'"],
] as const;

/** "5m ago", "3 days ago", "Jun 2026". */
function ago(iso?: string | null) {
  if (!iso) return null;
  const s = (Date.now() - new Date(iso).getTime()) / 1000;
  if (s < 3600) return `${Math.max(1, Math.round(s / 60))}m ago`;
  if (s < 86400) return `${Math.round(s / 3600)}h ago`;
  if (s < 86400 * 30) return `${Math.round(s / 86400)}d ago`;
  return new Date(iso).toLocaleDateString("en-IN", {
    month: "short",
    year: "numeric",
    timeZone: "Asia/Kolkata",
  });
}

/**
 * Quizzes (legacy content/quizzes, there "Quiz builder"; not in legacy: every quiz for super admins and content
 * managers, results, filters in the URL, grouped by subject, URLs /quizzes/<subject>/<quiz>).
 */
export function QuizzesClient() {
  const sp = useSearchParams();
  const one = (k: string) => sp.get(k) ?? "";
  const status =
    one("status") === "published" || one("status") === "draft"
      ? one("status")
      : "";
  const by = one("by") === "mine" || one("by") === "teachers" ? one("by") : "";
  const subjectParam = one("subject");
  const qRaw = one("q");
  const q = qRaw.trim().toLowerCase();
  const d = usePageData<Data>("/content/tests", { scope: "all" }, "tests");
  if (d.gate || !d.data) return d.gate;
  const { subjects, quizzes } = d.data;

  const subjectKey = (x: (typeof quizzes)[number]) =>
    x.subject ? (x.subject.url_slug ?? String(x.subject.id)) : NO_SUBJECT;
  const byAuthor = (x: (typeof quizzes)[number]) =>
    !by || (by === "mine" ? !!x.author?.mine : !x.author?.mine);
  const bySearch = (x: (typeof quizzes)[number]) =>
    !q ||
    [x.title, x.subject?.name, x.chapter?.title, x.author?.name, x.school].some(
      (v) => v?.toLowerCase().includes(q),
    );
  const pool = quizzes.filter((x) => byAuthor(x) && bySearch(x));
  const shown = pool.filter(
    (x) =>
      (!status || (status === "published") === x.is_published) &&
      (!subjectParam || subjectKey(x) === subjectParam),
  );

  // Figures over every quiz in view of the author/search filters.
  const published = pool.filter((x) => x.is_published).length;
  const questions = pool.reduce((n, x) => n + x.questions_count, 0);
  const notReady = pool.filter((x) => x.questions_count === 0).length;
  const attempts = pool.reduce((n, x) => n + (x.attempts_count ?? 0), 0);
  const rated = pool.filter((x) => x.attempts_count && x.avg_percent != null);
  const avg = rated.length
    ? Math.round(
        rated.reduce(
          (n, x) => n + (x.avg_percent ?? 0) * (x.attempts_count ?? 0),
          0,
        ) / rated.reduce((n, x) => n + (x.attempts_count ?? 0), 0),
      )
    : null;
  const passRated = pool.filter(
    (x) => x.attempts_count && x.pass_percent != null,
  );
  const pass = passRated.length
    ? Math.round(
        passRated.reduce(
          (n, x) => n + (x.pass_percent ?? 0) * (x.attempts_count ?? 0),
          0,
        ) / passRated.reduce((n, x) => n + (x.attempts_count ?? 0), 0),
      )
    : null;

  const groups = [...Map.groupBy(shown, subjectKey)].sort(([a], [b]) =>
    a === NO_SUBJECT ? 1 : b === NO_SUBJECT ? -1 : a.localeCompare(b),
  );
  const subjectChips = [...Map.groupBy(pool, subjectKey)]
    .map(([k, list]) => ({ k, subject: list[0].subject, n: list.length }))
    .sort((a, b) => b.n - a.n);
  const href = (next: Record<string, string>) => {
    const p = new URLSearchParams({
      ...(status && { status }),
      ...(by && { by }),
      ...(subjectParam && { subject: subjectParam }),
      ...(qRaw && { q: qRaw }),
      ...next,
    });
    for (const [k, v] of [...p]) if (!v) p.delete(k);
    return `/app/tests${p.size ? `?${p}` : ""}`;
  };
  const chip = (on: boolean) =>
    `inline-flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium ring-1 ring-inset transition ${on ? "bg-brand text-on-brand ring-brand" : "bg-card text-ink-2 ring-line hover:bg-primary-light"}`;
  const newQuiz = (className: string) => (
    <ModalButton
      label="+ New test"
      title="New test"
      description="Create it, then add its questions."
      className={className}
    >
      <QuizForm subjects={subjects} />
    </ModalButton>
  );
  const filtered = !!(status || by || subjectParam || q);

  return (
    <div className="space-y-6">
      <PageHero
        eyebrow="Course content"
        icon="📝"
        title="Tests"
        subtitle="Every test on the platform: yours and the ones teachers built for their classes, with questions, marks and how students score."
        actions={
          <>
            <Link href="/app/subjects" className={heroSecondary}>
              Subjects
            </Link>
            {newQuiz(heroPrimary)}
          </>
        }
        stats={[
          {
            label: "Tests",
            value: pool.length.toLocaleString("en-IN"),
            hint: `${published} published · ${pool.length - published} draft`,
          },
          {
            label: "Questions",
            value: questions.toLocaleString("en-IN"),
            hint: notReady ? (
              <span className="font-medium text-warning">
                {plural(notReady, "test", "tests")} without questions
              </span>
            ) : pool.length ? (
              `≈ ${(questions / pool.length).toFixed(1)} per test`
            ) : (
              "create a test first"
            ),
          },
          {
            label: "Attempts",
            value: attempts.toLocaleString("en-IN"),
            hint: `by ${plural(
              pool.reduce((n, x) => n + (x.students_count ?? 0), 0),
              "student",
            )}`,
          },
          {
            label: "Average score",
            value: avg === null ? "—" : `${avg}%`,
            hint: avg === null ? "no attempts yet" : "weighted by attempts",
          },
        ]}
        aside={
          pass === null ? undefined : (
            <ProgressRing
              value={pass}
              label="Pass rate"
              size={76}
              color="var(--success)"
            />
          )
        }
      />

      {/* Toolbar: search, status, author; subject chips below */}
      <div className="space-y-3 rounded-2xl bg-card p-3 shadow-card ring-1 ring-line">
        <div className="flex flex-wrap items-center gap-2">
          <Form
            action="/app/tests"
            role="search"
            className="flex min-w-52 flex-1"
          >
            {status && <input type="hidden" name="status" value={status} />}
            {by && <input type="hidden" name="by" value={by} />}
            {subjectParam && (
              <input type="hidden" name="subject" value={subjectParam} />
            )}
            <SearchField
              value={qRaw}
              placeholder="Search test, subject, chapter or teacher…"
              label="Search tests"
              clearHref={href({ q: "" })}
            />
          </Form>
          <Segmented
            label="Status"
            items={STATUSES.map(([v, label]) => ({
              key: v || "all",
              href: href({ status: v }),
              on: status === v,
              label,
              count: v
                ? pool.filter((x) => (v === "published") === x.is_published)
                    .length
                : pool.length,
            }))}
          />
          <Segmented
            label="Author"
            items={AUTHORS.map(([v, label]) => ({
              key: v || "all",
              href: href({ by: v }),
              on: by === v,
              label,
            }))}
          />
        </div>
        {subjectChips.length > 1 && (
          <nav
            aria-label="Subject"
            className="flex gap-1.5 overflow-x-auto pb-0.5"
          >
            <Link href={href({ subject: "" })} className={chip(!subjectParam)}>
              All subjects
            </Link>
            {subjectChips.map(({ k, subject, n }) => (
              <Link
                key={k}
                href={href({ subject: k })}
                className={chip(subjectParam === k)}
              >
                <span aria-hidden>{subject?.icon || "📝"}</span>
                {subject
                  ? `${subject.name}${subject.grade ? ` · ${subject.grade}` : ""}`
                  : "No subject"}
                <span className="tabular-nums opacity-60">{n}</span>
              </Link>
            ))}
          </nav>
        )}
        <p className="flex flex-wrap items-center gap-2 px-0.5 text-xs text-ink-3">
          <span>
            <b className="font-semibold tabular-nums text-ink">
              {shown.length}
            </b>{" "}
            of {plural(quizzes.length, "test", "tests")}
          </span>
          {filtered && (
            <Link
              href="/app/tests"
              className="font-medium text-brand hover:underline"
            >
              Clear filters
            </Link>
          )}
        </p>
      </div>

      {groups.length ? (
        <div className="space-y-6">
          {groups.map(([k, list]) => {
            const s = list[0].subject;
            return (
              <section
                key={k}
                aria-label={s?.name ?? "No subject"}
                className="overflow-hidden rounded-2xl bg-card shadow-card ring-1 ring-line"
              >
                <header className="flex items-center gap-3 border-b border-line px-5 py-3.5">
                  <span
                    aria-hidden
                    className="grid size-10 shrink-0 place-items-center rounded-xl text-lg"
                    style={tintTile(s?.color)}
                  >
                    {s?.icon || "📝"}
                  </span>
                  <div className="min-w-0 flex-1">
                    <h2 className="truncate font-semibold text-ink">
                      {s?.name ?? "No subject"}
                    </h2>
                    <p className="text-xs text-ink-3">
                      {[
                        s?.grade ? `Class ${s.grade}` : null,
                        plural(list.length, "test", "tests"),
                        `${list.reduce((n, x) => n + (x.attempts_count ?? 0), 0)} attempts`,
                      ]
                        .filter(Boolean)
                        .join(" · ")}
                    </p>
                  </div>
                  {s && (
                    <Link
                      href={`/app/subjects/${s.url_slug ?? s.id}`}
                      className="text-xs font-semibold text-brand hover:underline"
                    >
                      Subject →
                    </Link>
                  )}
                </header>
                <ul className="divide-y divide-line">
                  {list.map((x) => (
                    <li
                      key={x.id}
                      className="group relative flex flex-col gap-3 px-5 py-4 transition hover:bg-primary-light/30 lg:flex-row lg:items-center lg:gap-6"
                    >
                      <div className="min-w-0 lg:w-[38%] lg:shrink-0">
                        <Link
                          href={quizPath(x, x.subject)}
                          className="font-medium text-ink after:absolute after:inset-0 group-hover:underline"
                        >
                          {x.title}
                        </Link>
                        <p className="truncate text-xs text-ink-3">
                          {x.chapter?.title ?? "Whole subject"}
                        </p>
                        <div className="mt-1.5 flex flex-wrap gap-1.5 text-[11px]">
                          <span
                            className={`rounded-md px-1.5 py-0.5 ring-1 ring-inset ${x.questions_count ? "bg-page text-ink-2 ring-line" : "bg-warning-light font-medium text-warning ring-warning/25"}`}
                          >
                            {x.questions_count
                              ? plural(x.questions_count, "question")
                              : "No questions"}
                          </span>
                          <span className="rounded-md bg-page px-1.5 py-0.5 text-ink-2 ring-1 ring-inset ring-line">
                            {plural(x.total_marks, "mark")}
                            {x.pass_marks ? ` · pass ${x.pass_marks}` : ""}
                          </span>
                          <span className="rounded-md bg-page px-1.5 py-0.5 text-ink-2 ring-1 ring-inset ring-line">
                            {x.duration_min} min
                          </span>
                          {/* not in legacy (2026-11-29): what blocks publishing (the API's readiness check). */}
                          {!!x.readiness?.length && (
                            <span
                              title={x.readiness.join("\n")}
                              className="relative z-10 cursor-help rounded-md bg-warning-light px-1.5 py-0.5 font-medium text-warning ring-1 ring-inset ring-warning/25"
                            >
                              {x.is_published
                                ? "Needs attention"
                                : `Incomplete · ${x.readiness.length} to fix`}
                            </span>
                          )}
                        </div>
                      </div>
                      <div className="grid min-w-0 flex-1 grid-cols-2 gap-x-5 gap-y-2 sm:grid-cols-4">
                        <Fig
                          label="Attempts"
                          value={(x.attempts_count ?? 0).toLocaleString(
                            "en-IN",
                          )}
                          note={plural(x.students_count ?? 0, "student")}
                        />
                        <div className="min-w-0">
                          <p className="text-[11px] text-ink-3">Average</p>
                          {x.avg_percent != null ? (
                            <p className="flex items-center gap-2">
                              <span className="text-sm font-semibold tabular-nums text-ink">
                                {x.avg_percent}%
                              </span>
                              <span className="h-1.5 w-12 overflow-hidden rounded-full bg-primary-light">
                                <span
                                  className={`block h-full rounded-full ${x.avg_percent >= 60 ? "bg-success" : "bg-warning"}`}
                                  style={{ width: `${x.avg_percent}%` }}
                                />
                              </span>
                            </p>
                          ) : (
                            <p className="text-sm text-ink-3">—</p>
                          )}
                        </div>
                        <Fig
                          label="Pass rate"
                          value={
                            x.pass_percent != null ? `${x.pass_percent}%` : "—"
                          }
                          note={
                            x.last_attempt_at
                              ? `last ${ago(x.last_attempt_at)}`
                              : "no attempts yet"
                          }
                        />
                        <Fig
                          label="Made by"
                          value={
                            x.author?.mine ? "You" : (x.author?.name ?? "—")
                          }
                          note={
                            x.author?.mine
                              ? undefined
                              : (x.school ??
                                (x.author?.role
                                  ? x.author.role
                                      .replace(/_/g, " ")
                                      .replace(/^./, (c) => c.toUpperCase())
                                  : undefined))
                          }
                        />
                      </div>
                      <div className="flex shrink-0 items-center gap-3 lg:w-28 lg:justify-end">
                        <StatusPill
                          tone={x.is_published ? "success" : "warning"}
                        >
                          {x.is_published ? "Published" : "Draft"}
                        </StatusPill>
                      </div>
                    </li>
                  ))}
                </ul>
              </section>
            );
          })}
        </div>
      ) : (
        <div className="rounded-2xl bg-card shadow-card ring-1 ring-line">
          <EmptyState
            icon="📝"
            title={
              quizzes.length ? "No tests match these filters" : "No tests yet"
            }
            hint={
              quizzes.length
                ? "Try another status, author, subject or search."
                : "Create a test, then add its questions."
            }
            action={
              quizzes.length ? (
                <Link
                  href="/app/tests"
                  className="text-sm font-medium text-brand hover:underline"
                >
                  Show all tests
                </Link>
              ) : (
                newQuiz(heroPrimary)
              )
            }
          />
        </div>
      )}
    </div>
  );
}

function Fig({
  label,
  value,
  note,
}: {
  label: string;
  value: React.ReactNode;
  note?: React.ReactNode;
}) {
  return (
    <div className="min-w-0">
      <p className="text-[11px] text-ink-3">{label}</p>
      <p className="truncate text-sm font-semibold tabular-nums text-ink">
        {value}
      </p>
      {note && <p className="truncate text-[10px] text-ink-3">{note}</p>}
    </div>
  );
}
