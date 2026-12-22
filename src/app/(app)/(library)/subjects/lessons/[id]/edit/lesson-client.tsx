"use client";

import Link from "next/link";
import { ConfirmButton } from "@/components/confirm-button";
import {
  PageHero,
  Panel,
  StatusPill,
  Trail,
  heroSecondary,
} from "@/components/kit";
import { deleteLesson, updateLesson } from "@/lib/content-actions";
import { useParams } from "next/navigation";
import {
  PageSkeleton,
  usePageData,
  useCanonical,
} from "@/components/browser-page";
import type { contentApi } from "@/lib/content-api";
import { clock, durationLabel } from "@/lib/duration";
import { mediaUrlBrowser } from "@/lib/media-browser";
import { isSignedFileUrl } from "@/lib/signed-file";
import { LessonVideo } from "@/components/lesson-video";
import { ReadOnlyPanel } from "../../../../../super/institutions/read-only-panel";
import { LessonForm } from "../../../lesson-form";
import { PublishChecklist, publishState } from "../../../publish-checklist";

// 2026-11-30: loaded in the browser (not in legacy)
type LessonData = Awaited<ReturnType<typeof contentApi.lesson>>;
type ChapterData = Awaited<ReturnType<typeof contentApi.chapter>>;
const ICON = { video: "🎬", pdf: "📄", text: "📝" } as const;
const TYPE = { video: "Video", pdf: "PDF", text: "Text" } as const;
const plural = (n: number, one: string, many = `${one}s`) =>
  `${n.toLocaleString("en-IN")} ${n === 1 ? one : many}`;
const lessonHref = (l: { url_slug?: string; id: number }) =>
  `/app/lessons/${l.url_slug ?? l.id}`;

/** One lesson: read-only first with Edit (the form), its media, learners and the chapter's other lessons (layout not in legacy). */
export function LessonClient() {
  const { id = "" } = useParams<{ id: string }>();
  const les = usePageData<LessonData>(
    `/content/lessons/${encodeURIComponent(id)}`,
    {},
    "this lesson",
  );
  useCanonical(id, les.data?.lesson.url_slug, "/app/lessons");
  const lesson = les.data?.lesson;
  // The chapter gives the lesson's neighbours and its learner figures (not in legacy).
  const chapterRef = lesson
    ? (lesson.chapter.url_slug ?? lesson.chapter_id)
    : null;
  const chap = usePageData<ChapterData>(
    chapterRef === null
      ? null
      : `/content/chapters/${encodeURIComponent(String(chapterRef))}`,
    {},
    "this lesson",
  );
  if (les.gate || !lesson || chapterRef === null)
    return les.gate ?? <PageSkeleton />;
  if (chap.gate || !chap.data) return chap.gate ?? <PageSkeleton />;
  const subject = lesson.chapter.subject;
  const { chapter, insights } = chap.data;
  const siblings = chapter.lessons;
  const at = siblings.findIndex((l) => l.id === lesson.id);
  const prev = siblings[at - 1];
  const next = siblings[at + 1];
  const stats = insights?.lessons[String(lesson.id)];
  const media = mediaUrlBrowser(lesson.content_url);
  const thumb = mediaUrlBrowser(lesson.thumbnail);
  // not in legacy (2026-12-22, owner): editors preview uploaded videos in the shared player
  // (encrypted HLS or our signed file, watermarked with their own name; the API decides).
  const uploaded =
    lesson.type === "video" &&
    (lesson.playback === "hls" || isSignedFileUrl(media));
  // A file of the legacy app (/media/…, /cloud/…): never carried over, so there is nothing to play.
  const legacyMissing =
    lesson.type === "video" &&
    !uploaded &&
    !!lesson.content_url &&
    !/^https?:\/\//i.test(lesson.content_url);
  const note = "rounded-xl p-3 text-sm ring-1";
  const words = lesson.content_body
    ? lesson.content_body.split(/\s+/).filter(Boolean).length
    : 0;
  const length =
    lesson.duration_sec > 0 ? durationLabel(lesson.duration_sec) : "";
  const muted = (t: string) => <span className="text-ink-3">{t}</span>;
  const missing = lesson.readiness ?? [];
  const state = publishState(
    lesson.is_published,
    missing,
    lesson.publish_when_ready,
  );

  return (
    <div className="space-y-6">
      <Trail
        items={[
          { href: "/app/subjects", label: "Subjects" },
          {
            href: `/app/subjects/${subject.url_slug ?? subject.id}`,
            label: subject.name,
          },
          { href: `/app/chapters/${chapterRef}`, label: lesson.chapter.title },
          { label: lesson.title },
        ]}
      />

      <PageHero
        eyebrow={`Lesson ${at >= 0 ? `${at + 1} of ${siblings.length}` : lesson.sort_order} · ${lesson.chapter.title}`}
        title={lesson.title}
        icon={ICON[lesson.type]}
        accent={subject.color || undefined}
        chips={[
          state === "waiting"
            ? { label: "⏳ Publishes when ready", tone: "warning" as const }
            : state === "attention"
              ? {
                  label: "Published · needs attention",
                  tone: "danger" as const,
                }
              : {
                  label: lesson.is_published ? "Published" : "Draft",
                  tone: lesson.is_published
                    ? ("success" as const)
                    : ("warning" as const),
                },
          {
            label: `${ICON[lesson.type]} ${TYPE[lesson.type]}`,
            tone: "outline",
          },
          ...(lesson.is_free
            ? [{ label: "Free preview", tone: "brand" as const }]
            : []),
          ...(lesson.video_status === "failed"
            ? [{ label: "Video failed", tone: "danger" as const }]
            : lesson.playback === "processing"
              ? [{ label: "Processing", tone: "warning" as const }]
              : legacyMissing
                ? [{ label: "Video missing", tone: "danger" as const }]
                : []),
        ]}
        actions={
          <>
            <nav
              aria-label="Other lessons"
              className="flex items-center gap-1.5"
            >
              {prev ? (
                <Link
                  href={lessonHref(prev)}
                  className={heroSecondary}
                  title={prev.title}
                >
                  ← Previous
                </Link>
              ) : (
                <span
                  className={`${heroSecondary} pointer-events-none opacity-40`}
                >
                  ← Previous
                </span>
              )}
              {next ? (
                <Link
                  href={lessonHref(next)}
                  className={heroSecondary}
                  title={next.title}
                >
                  Next →
                </Link>
              ) : (
                <span
                  className={`${heroSecondary} pointer-events-none opacity-40`}
                >
                  Next →
                </span>
              )}
            </nav>
            <ConfirmButton
              action={deleteLesson.bind(null, lesson.id, chapterRef)}
              message={`Delete "${lesson.title}"?`}
              className={`${heroSecondary} hover:text-danger`}
            >
              Delete lesson
            </ConfirmButton>
          </>
        }
        stats={[
          {
            label: "Length",
            value: length || "—",
            hint: length
              ? `${clock(lesson.duration_sec)} ${lesson.type === "video" ? "of video" : "to work through"}`
              : "not set",
          },
          {
            label: "Learners",
            value: (stats?.learners ?? 0).toLocaleString("en-IN"),
            hint: stats
              ? `${stats.completed} completed`
              : "nobody has opened it yet",
          },
          {
            label: "Avg progress",
            value: stats?.avg_percent != null ? `${stats.avg_percent}%` : "—",
            hint: stats ? plural(stats.views, "view") : "no views yet",
          },
          {
            label: "Notes",
            value: words ? words.toLocaleString("en-IN") : "—",
            hint: words
              ? `words · about ${Math.max(1, Math.round(words / 200))} min to read`
              : "no notes yet",
          },
        ]}
      />

      <div className="grid gap-6 [&>*]:min-w-0 lg:grid-cols-[minmax(0,1fr)_360px] lg:items-start">
        <ReadOnlyPanel
          title="Lesson details"
          subtitle="Title, media, notes and visibility. Saving returns to the chapter."
          rows={[
            [
              "Title",
              <span key="t" className="font-medium">
                {lesson.title}
              </span>,
            ],
            ["Type", `${ICON[lesson.type]} ${TYPE[lesson.type]}`],
            [
              "Length",
              length ? (
                <span key="d">
                  {length}{" "}
                  <span className="text-ink-3">
                    ({clock(lesson.duration_sec)})
                  </span>
                </span>
              ) : (
                muted("Not set")
              ),
            ],
            [
              "Status",
              <StatusPill
                key="s"
                tone={
                  state === "live"
                    ? "success"
                    : state === "attention"
                      ? "danger"
                      : "warning"
                }
              >
                {lesson.is_published
                  ? "Published: students can see it"
                  : state === "waiting"
                    ? "Waiting: publishes once complete"
                    : "Draft: hidden from students"}
              </StatusPill>,
            ],
            [
              "Access",
              lesson.is_free
                ? "Free preview: open to everyone"
                : "Students with access to the subject",
            ],
            ["Position", `${lesson.sort_order} in ${lesson.chapter.title}`],
            [
              "Notes",
              lesson.content_body ? (
                <div
                  key="b"
                  className="max-h-80 overflow-y-auto whitespace-pre-line rounded-lg bg-page/50 p-3 text-sm leading-relaxed ring-1 ring-inset ring-line"
                >
                  {lesson.content_body}
                </div>
              ) : (
                muted("No notes")
              ),
            ],
          ]}
        >
          <LessonForm
            action={updateLesson.bind(null, lesson.id, chapterRef)}
            initial={lesson}
            edit
            submitLabel="Save lesson"
            chapterId={chapterRef}
            lessonId={lesson.id}
          />
        </ReadOnlyPanel>

        <aside className="space-y-6">
          <PublishChecklist
            what="lesson"
            published={lesson.is_published}
            missing={missing}
            waiting={lesson.publish_when_ready}
          />
          <Panel
            title="Media"
            subtitle={
              lesson.type === "text"
                ? "Text lesson: the notes are the content"
                : undefined
            }
          >
            <div className="space-y-3">
              {lesson.playback === "processing" ? (
                // not in legacy: the worker is transcoding the upload to encrypted HLS.
                <p className={`${note} bg-page text-ink-2 ring-line`}>
                  ⏳ Video is processing. It will be ready to play in a few
                  minutes.
                </p>
              ) : lesson.video_status === "failed" ? (
                <p
                  className={`${note} bg-danger-light text-danger ring-danger/25`}
                >
                  The uploaded video could not be processed. Please upload it
                  again.
                </p>
              ) : legacyMissing ? (
                <p
                  className={`${note} bg-danger-light text-danger ring-danger/25`}
                >
                  This lesson&rsquo;s video file was on the old website and
                  wasn&rsquo;t moved to the new one, so students can&rsquo;t
                  play it. Please upload the video again.
                </p>
              ) : uploaded ? (
                <div className="space-y-2">
                  <LessonVideo
                    lessonId={Number(lesson.id)}
                    playback={lesson.playback === "hls" ? "hls" : "url"}
                    src={lesson.playback === "hls" ? null : media}
                    poster={thumb}
                    title={lesson.title}
                  />
                  <p className="text-xs text-ink-3">
                    Preview: press play to check the video. It shows your name
                    as a watermark, as students see theirs.
                  </p>
                </div>
              ) : (
                <>
                  {media && lesson.type === "video" && (
                    <video
                      src={media}
                      controls
                      preload="metadata"
                      poster={thumb ?? undefined}
                      className="w-full rounded-xl ring-1 ring-line"
                    />
                  )}
                  {media && lesson.type === "pdf" && (
                    <a
                      href={media}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1.5 text-sm font-medium text-brand hover:underline"
                    >
                      📄 Open the PDF ↗
                    </a>
                  )}
                  {!media && lesson.type !== "text" && (
                    <p className="text-sm text-ink-3">No file or link yet.</p>
                  )}
                  {media && !isSignedFileUrl(media) && (
                    <p className="break-all text-[11px] text-ink-3">
                      {lesson.content_url}
                    </p>
                  )}
                </>
              )}
              {thumb && (
                <figure>
                  {/* eslint-disable-next-line @next/next/no-img-element -- stored media on another origin (signed link) */}
                  <img
                    src={thumb}
                    alt="Current thumbnail"
                    className="aspect-video w-full rounded-xl object-cover ring-1 ring-line"
                  />
                  <figcaption className="mt-1 text-[11px] text-ink-3">
                    Thumbnail on the lesson card
                  </figcaption>
                </figure>
              )}
            </div>
          </Panel>

          <Panel
            flush
            title="In this chapter"
            subtitle={plural(siblings.length, "lesson")}
            action={
              <Link
                href={`/app/chapters/${chapterRef}`}
                className="text-xs font-medium text-brand hover:underline"
              >
                Open chapter
              </Link>
            }
          >
            <ol className="max-h-96 divide-y divide-line overflow-y-auto">
              {siblings.map((l) => {
                const me = l.id === lesson.id;
                return (
                  <li key={l.id}>
                    <Link
                      href={lessonHref(l)}
                      aria-current={me ? "page" : undefined}
                      className={`flex items-center gap-3 px-5 py-2.5 text-sm transition hover:bg-primary-light/40 ${me ? "bg-primary-light/60 font-semibold text-ink" : "text-ink-2"}`}
                    >
                      <span className="w-5 shrink-0 text-right tabular-nums text-ink-3">
                        {l.sort_order}.
                      </span>
                      <span aria-hidden>{ICON[l.type]}</span>
                      <span className="min-w-0 flex-1 truncate">{l.title}</span>
                      {l.duration_sec > 0 && (
                        <span className="shrink-0 text-[11px] tabular-nums text-ink-3">
                          {clock(l.duration_sec)}
                        </span>
                      )}
                      {!l.is_published && (
                        <span className="shrink-0 text-[10px] font-medium text-warning">
                          Draft
                        </span>
                      )}
                    </Link>
                  </li>
                );
              })}
            </ol>
          </Panel>
        </aside>
      </div>
    </div>
  );
}
