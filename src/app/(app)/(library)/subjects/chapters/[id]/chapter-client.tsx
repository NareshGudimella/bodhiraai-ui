"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { ConfirmButton } from "@/components/confirm-button";
import {
  EmptyState,
  PageHero,
  Panel,
  Segmented,
  StatusPill,
  Trail,
  heroPrimary,
  heroSecondary,
  rowClass,
  rowLinkClass,
  tintTile,
} from "@/components/kit";
import {
  createLesson,
  deleteChapter,
  setChapterPublished,
} from "@/lib/content-actions";
import { PublishChecklist, publishState } from "../../publish-checklist";
import { EditChapterButton } from "../../[id]/chapter-form";
import type { ChapterInsights, contentApi } from "@/lib/content-api";
import { useParams, useSearchParams } from "next/navigation";
import { usePageData, useCanonical } from "@/components/browser-page";
import { mediaUrlBrowser } from "@/lib/media-browser";
import { quizPath } from "@/lib/quiz-path";
import { clock } from "@/lib/duration";
import { LessonForm } from "../../lesson-form";

// 2026-11-30: loaded in the browser (not in legacy)
type Detail = Awaited<ReturnType<typeof contentApi.chapter>>;
const ICON = { video: "🎬", pdf: "📄", text: "📝" } as const;
const TYPE = { video: "Video", pdf: "PDF", text: "Text" } as const;
const plural = (n: number, one: string, many = `${one}s`) =>
  `${n.toLocaleString("en-IN")} ${n === 1 ? one : many}`;
const hours = (sec: number) =>
  sec >= 3600
    ? `${Math.floor(sec / 3600)}h ${Math.round((sec % 3600) / 60)}m`
    : `${Math.round(sec / 60)} min`;
const pct = (a: number, b: number) => (b ? Math.round((a / b) * 100) : 0);
const STATUSES = [
  ["", "All"],
  ["published", "Published"],
  ["draft", "Drafts"],
] as const;
const EMPTY: ChapterInsights = {
  lessons: {},
  learners: { started: 0, finished: 0, last_activity_at: null },
  quizzes: [],
  chapters: { total: 0, prev: null, next: null },
};

/**
 * One chapter: its lessons (outline with learner progress), figures, quizzes and neighbours (legacy content/chapter;
 * layout not in legacy). The add-lesson form opens on demand (`?add=lesson`); a successful save redirects here, closing it.
 */
export function ChapterClient() {
  const { id = "" } = useParams<{ id: string }>();
  const sp = useSearchParams();
  const status =
    sp.get("status") === "published" || sp.get("status") === "draft"
      ? (sp.get("status") as "published" | "draft")
      : "";
  const adding = sp.get("add") === "lesson";
  const d = usePageData<Detail>(
    `/content/chapters/${encodeURIComponent(id)}`,
    {},
    "this chapter",
  );
  useCanonical(id, d.data?.chapter.url_slug, "/app/chapters");
  if (d.gate || !d.data) return d.gate;
  const { chapter, insights = EMPTY } = d.data;
  const subject = chapter.subject;
  const subjectRef = subject.url_slug ?? chapter.subject_id;
  const here = `/app/chapters/${chapter.url_slug ?? chapter.id}`;
  const addHref = `${here}?add=lesson#add-lesson`;
  const lessons = chapter.lessons;
  const published = lessons.filter((l) => l.is_published).length;
  const free = lessons.filter((l) => l.is_free).length;
  const seconds = lessons.reduce((n, l) => n + l.duration_sec, 0);
  const byType = (["video", "pdf", "text"] as const)
    .map((t) => [t, lessons.filter((l) => l.type === t).length] as const)
    .filter(([, n]) => n);
  const shown = lessons.filter(
    (l) => !status || (status === "published") === l.is_published,
  );
  const accent = subject.color || "var(--primary)";
  const issues = lessons.filter(
    (l) => l.video_status === "failed" || l.playback === "processing",
  );
  const { learners, quizzes, chapters: nav } = insights;
  const missing = chapter.readiness ?? [];
  const state = publishState(
    chapter.is_published,
    missing,
    chapter.publish_when_ready,
  );
  // The action sets the flash message and refreshes the server tree; the chapter itself loads again here.
  const publish = async (on: boolean) => {
    await setChapterPublished(chapter.url_slug ?? chapter.id, on);
    await d.reload();
  };
  const publishBtn = chapter.is_published ? (
    <form action={() => publish(false)}>
      <button className={heroSecondary}>Unpublish</button>
    </form>
  ) : (
    <form action={() => publish(true)}>
      <button
        disabled={missing.length > 0}
        title={missing.length ? `To publish: ${missing.join("; ")}` : undefined}
        className={`${heroPrimary} disabled:cursor-not-allowed disabled:opacity-50`}
      >
        Publish chapter
      </button>
    </form>
  );

  return (
    <div className="space-y-6">
      <Trail
        items={[
          { href: "/app/subjects", label: "Subjects" },
          { href: `/app/subjects/${subjectRef}`, label: subject.name },
          { label: chapter.title },
        ]}
      />

      <PageHero
        eyebrow={`Chapter ${chapter.sort_order}${nav.total ? ` of ${nav.total}` : ""} · ${subject.name}`}
        title={chapter.title}
        subtitle={chapter.description}
        icon={subject.icon || "📘"}
        accent={accent}
        chips={[
          state === "waiting"
            ? { label: "⏳ Publishes when ready", tone: "warning" as const }
            : state === "attention"
              ? {
                  label: "Published · needs attention",
                  tone: "danger" as const,
                }
              : {
                  label: chapter.is_published ? "Published" : "Draft",
                  tone: chapter.is_published
                    ? ("success" as const)
                    : ("warning" as const),
                },
          ...(subject.grade ? [{ label: `Class ${subject.grade}` }] : []),
          ...byType.map(([t, n]) => ({
            label: `${ICON[t]} ${plural(n, TYPE[t].toLowerCase())}`,
            tone: "outline" as const,
          })),
          ...(issues.length
            ? [
                {
                  label: `${plural(issues.length, "video")} need attention`,
                  tone: "danger" as const,
                },
              ]
            : []),
        ]}
        actions={
          <>
            <ConfirmButton
              action={deleteChapter.bind(
                null,
                chapter.url_slug ?? chapter.id,
                subjectRef,
              )}
              message={`Delete "${chapter.title}" and all its lessons?`}
              className={`${heroSecondary} hover:text-danger`}
            >
              Delete chapter
            </ConfirmButton>
            <EditChapterButton
              chapter={{
                id: chapter.url_slug ?? chapter.id,
                title: chapter.title,
                description: chapter.description,
                sort_order: chapter.sort_order,
              }}
              onSaved={() => void d.reload()}
              className={heroSecondary}
            />
            {publishBtn}
            {!adding && (
              <Link href={addHref} className={heroPrimary}>
                + Add lesson
              </Link>
            )}
          </>
        }
        stats={[
          {
            label: "Lessons",
            value: lessons.length,
            hint: lessons.length
              ? `${published} published · ${lessons.length - published} draft`
              : "add the first lesson",
          },
          {
            label: "Watch time",
            value: seconds ? hours(seconds) : "—",
            hint: seconds
              ? `${free} free preview${free === 1 ? "" : "s"}`
              : "no timed lessons",
          },
          {
            label: "Learners",
            value: learners.started.toLocaleString("en-IN"),
            hint: learners.started
              ? `${learners.finished} finished every lesson`
              : "nobody has started yet",
          },
          {
            label: "Tests",
            value: quizzes.length,
            hint: quizzes.length
              ? plural(
                  quizzes.reduce((n, q) => n + q.questions, 0),
                  "question",
                )
              : "none for this chapter",
          },
        ]}
      />

      <div className="grid gap-6 [&>*]:min-w-0 lg:grid-cols-[minmax(0,1fr)_400px] lg:items-start">
        <Panel
          flush
          title="Lessons"
          subtitle="In teaching order, with how far learners got. Open a lesson to see or edit it."
          action={
            <Segmented
              label="Lesson status"
              items={STATUSES.map(([v, label]) => ({
                key: v || "all",
                href: v ? `${here}?status=${v}` : here,
                on: status === v,
                label,
                count: v
                  ? lessons.filter(
                      (l) => (v === "published") === l.is_published,
                    ).length
                  : lessons.length,
              }))}
            />
          }
        >
          {shown.length ? (
            <ol className="divide-y divide-line">
              {shown.map((l) => {
                const thumb = mediaUrlBrowser(l.thumbnail);
                const p = insights.lessons[String(l.id)];
                const avg = p?.avg_percent ?? 0;
                return (
                  <li key={l.id} className={`${rowClass} items-center`}>
                    <span className="relative shrink-0">
                      {thumb ? (
                        // eslint-disable-next-line @next/next/no-img-element -- stored media on another origin (signed link)
                        <img
                          src={thumb}
                          alt=""
                          className="h-12 w-20 rounded-lg object-cover ring-1 ring-line sm:h-14 sm:w-24"
                        />
                      ) : (
                        <span
                          aria-hidden
                          className="grid h-12 w-20 place-items-center rounded-lg text-xl ring-1 ring-line sm:h-14 sm:w-24"
                          style={tintTile(subject.color)}
                        >
                          {ICON[l.type]}
                        </span>
                      )}
                      {l.duration_sec > 0 && (
                        <span className="absolute bottom-1 right-1 rounded bg-black/70 px-1 text-[10px] font-medium tabular-nums text-white">
                          {clock(l.duration_sec)}
                        </span>
                      )}
                    </span>
                    <div className="min-w-0 flex-1">
                      <Link
                        href={`/app/lessons/${l.url_slug ?? l.id}`}
                        className={rowLinkClass}
                      >
                        <span className="tabular-nums text-ink-3">
                          {l.sort_order}.
                        </span>{" "}
                        {l.title}
                      </Link>
                      <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-ink-3">
                        <span className="rounded-md bg-page px-1.5 py-px font-medium text-ink-2 ring-1 ring-inset ring-line">
                          {ICON[l.type]} {TYPE[l.type]}
                        </span>
                        {l.is_free && (
                          <span className="font-medium text-success">
                            Free preview
                          </span>
                        )}
                        {l.video_status === "failed" && (
                          <span className="font-medium text-danger">
                            Video failed: upload again
                          </span>
                        )}
                        {l.playback === "processing" && (
                          <span className="font-medium text-warning">
                            Processing video…
                          </span>
                        )}
                        {l.type !== "video" && l.content_body && (
                          <span>
                            {plural(
                              l.content_body.split(/\s+/).filter(Boolean)
                                .length,
                              "word",
                            )}{" "}
                            of notes
                          </span>
                        )}
                      </p>
                      {/* Learner progress: average progress of those who opened it, and how many finished. */}
                      <div className="mt-2 flex items-center gap-2">
                        <span
                          className="h-1.5 w-32 overflow-hidden rounded-full bg-primary-light"
                          role="meter"
                          aria-label="Average progress"
                          aria-valuenow={avg}
                          aria-valuemin={0}
                          aria-valuemax={100}
                        >
                          <span
                            className={`block h-full rounded-full ${avg >= 100 ? "bg-success" : "bg-primary"}`}
                            style={{ width: `${avg}%` }}
                          />
                        </span>
                        <span className="text-[11px] tabular-nums text-ink-3">
                          {p ? (
                            <>
                              {plural(p.learners, "learner")} · {p.completed}{" "}
                              completed
                              {p.avg_percent !== null
                                ? ` · avg ${p.avg_percent}%`
                                : ""}
                            </>
                          ) : (
                            "Not opened yet"
                          )}
                        </span>
                      </div>
                    </div>
                    <LessonState l={l} />
                    <svg
                      aria-hidden
                      viewBox="0 0 20 20"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.8"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      className="size-4 shrink-0 text-ink-3 transition group-hover:translate-x-0.5 group-hover:text-ink"
                    >
                      <path d="M7.5 5l5 5-5 5" />
                    </svg>
                  </li>
                );
              })}
            </ol>
          ) : (
            <EmptyState
              icon="🎬"
              title={
                lessons.length
                  ? `No ${status === "draft" ? "draft" : "published"} lessons`
                  : "No lessons yet"
              }
              hint={
                lessons.length
                  ? "Try another tab."
                  : "Video, PDF or text: start with the chapter's first lesson."
              }
              action={
                !lessons.length &&
                !adding && (
                  <Link href={addHref} className={heroPrimary}>
                    + Add the first lesson
                  </Link>
                )
              }
            />
          )}
        </Panel>

        {adding ? (
          // Inline, not a modal: a video upload runs for minutes and must not close on Esc or a backdrop click.
          <Panel
            id="add-lesson"
            title="Add lesson"
            subtitle="Video, PDF or text. A video's length and thumbnail are taken from the file."
            className="scroll-mt-6 ring-2 ring-primary"
            action={
              <Link
                href={here}
                className="text-sm font-medium text-ink-3 hover:text-ink hover:underline"
              >
                Cancel
              </Link>
            }
          >
            <LessonForm
              action={createLesson.bind(null, chapter.id)}
              submitLabel="Add lesson"
              chapterId={chapter.url_slug ?? chapter.id}
              onSaved={d.reload}
            />
          </Panel>
        ) : (
          <div className="space-y-6">
            <PublishChecklist
              what="chapter"
              published={chapter.is_published}
              missing={missing}
              waiting={chapter.publish_when_ready}
            />
            <Panel
              title="Learner progress"
              subtitle="Across every lesson in this chapter"
            >
              {learners.started ? (
                <div className="space-y-3">
                  <Meter
                    label="Finished every lesson"
                    value={learners.finished}
                    of={learners.started}
                  />
                  <Facts
                    items={[
                      ["Started", plural(learners.started, "learner")],
                      [
                        "Still going",
                        (learners.started - learners.finished).toLocaleString(
                          "en-IN",
                        ),
                      ],
                      [
                        "Last activity",
                        learners.last_activity_at
                          ? new Date(
                              learners.last_activity_at,
                            ).toLocaleDateString("en-IN", {
                              day: "numeric",
                              month: "short",
                              year: "numeric",
                              timeZone: "Asia/Kolkata",
                            })
                          : "—",
                      ],
                    ]}
                  />
                </div>
              ) : (
                <p className="text-sm text-ink-3">
                  No learner has opened this chapter yet.
                </p>
              )}
            </Panel>

            <Panel
              flush
              title="Tests"
              subtitle="Tests on this chapter"
              action={
                <Link
                  href={`/app/tests/${subject.url_slug ?? subject.id}`}
                  className="text-xs font-medium text-brand hover:underline"
                >
                  All tests
                </Link>
              }
            >
              {quizzes.length ? (
                <ul className="divide-y divide-line">
                  {quizzes.map((q) => (
                    <li key={q.id} className={`${rowClass} items-center py-3`}>
                      <span
                        aria-hidden
                        className="grid size-9 shrink-0 place-items-center rounded-lg bg-page text-base ring-1 ring-inset ring-line"
                      >
                        ❓
                      </span>
                      <div className="min-w-0 flex-1">
                        <Link
                          href={quizPath(q, subject)}
                          className={`${rowLinkClass} text-sm`}
                        >
                          {q.title}
                        </Link>
                        <p className="text-[11px] text-ink-3">
                          {plural(q.questions, "question")} ·{" "}
                          {plural(q.attempts, "attempt")}
                        </p>
                      </div>
                      <StatusPill tone={q.is_published ? "success" : "warning"}>
                        {q.is_published ? "Live" : "Draft"}
                      </StatusPill>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="px-5 py-4 text-sm text-ink-3">
                  No test for this chapter yet.
                </p>
              )}
            </Panel>

            <Panel title="Chapter details">
              <Facts
                items={[
                  [
                    "Subject",
                    <Link
                      key="s"
                      href={`/app/subjects/${subjectRef}`}
                      className="text-brand hover:underline"
                    >
                      {subject.name}
                    </Link>,
                  ],
                  [
                    "Position",
                    `${chapter.sort_order}${nav.total ? ` of ${nav.total}` : ""}`,
                  ],
                  ["Status", chapter.is_published ? "Published" : "Draft"],
                  [
                    "Content",
                    byType.length
                      ? byType
                          .map(([t, n]) => `${n} ${TYPE[t].toLowerCase()}`)
                          .join(", ")
                      : "Empty",
                  ],
                ]}
              />
              {(nav.prev || nav.next) && (
                <nav
                  aria-label="Other chapters"
                  className="mt-4 grid gap-2 border-t border-line pt-4 sm:grid-cols-2 lg:grid-cols-1"
                >
                  {nav.prev && <Sibling dir="Previous" c={nav.prev} />}
                  {nav.next && <Sibling dir="Next" c={nav.next} />}
                </nav>
              )}
            </Panel>
          </div>
        )}
      </div>
    </div>
  );
}

function Facts({ items }: { items: [string, ReactNode][] }) {
  return (
    <dl className="grid grid-cols-2 gap-x-4 gap-y-3 text-sm">
      {items.map(([k, v]) => (
        <div key={k} className="min-w-0">
          <dt className="text-[11px] uppercase tracking-wide text-ink-3">
            {k}
          </dt>
          <dd className="mt-0.5 truncate font-medium text-ink">{v}</dd>
        </div>
      ))}
    </dl>
  );
}

function Meter({
  label,
  value,
  of,
}: {
  label: string;
  value: number;
  of: number;
}) {
  const p = pct(value, of);
  return (
    <div>
      <p className="flex items-baseline justify-between text-xs">
        <span className="text-ink-3">{label}</span>
        <span className="font-semibold tabular-nums text-ink">{p}%</span>
      </p>
      <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-primary-light">
        <div
          className="h-full rounded-full bg-success"
          style={{ width: `${Math.max(p, 2)}%` }}
        />
      </div>
    </div>
  );
}

function Sibling({
  dir,
  c,
}: {
  dir: "Previous" | "Next";
  c: NonNullable<ChapterInsights["chapters"]["prev"]>;
}) {
  return (
    <Link
      href={`/app/chapters/${c.url_slug ?? c.id}`}
      className="group block rounded-xl bg-page/60 px-3 py-2.5 ring-1 ring-inset ring-line transition hover:ring-primary"
    >
      <span className="block text-[11px] text-ink-3">
        {dir === "Previous" ? "← Previous" : "Next →"} ·{" "}
        {plural(c.lessons, "lesson")}
        {c.is_published ? "" : " · draft"}
      </span>
      <span className="block truncate text-sm font-medium text-ink group-hover:underline">
        {c.title}
      </span>
    </Link>
  );
}

/** A lesson's publish state in the outline (not in legacy, 2026-11-29). */
function LessonState({
  l,
}: {
  l: {
    is_published: boolean;
    publish_when_ready?: boolean;
    readiness?: string[];
  };
}) {
  const missing = l.readiness ?? [];
  const state = publishState(l.is_published, missing, l.publish_when_ready);
  const pill = {
    live: <StatusPill tone="success">Published</StatusPill>,
    attention: <StatusPill tone="danger">Needs attention</StatusPill>,
    ready: <StatusPill tone="neutral">Draft · ready</StatusPill>,
    waiting: <StatusPill tone="warning">Publishes when ready</StatusPill>,
    draft: <StatusPill tone="warning">Draft</StatusPill>,
  }[state];
  return (
    <span
      className="flex max-w-56 shrink-0 flex-col items-end gap-1 text-right"
      title={missing.length ? missing.join("\n") : undefined}
    >
      {pill}
      {missing.length > 0 && (
        <span className="text-[11px] leading-tight text-ink-3">
          {missing[0]}
          {missing.length > 1 ? ` +${missing.length - 1} more` : ""}
        </span>
      )}
    </span>
  );
}
