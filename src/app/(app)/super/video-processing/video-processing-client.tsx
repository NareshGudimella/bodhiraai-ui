"use client";

import Link from "next/link";
import { useEffect } from "react";
import { usePageData } from "@/components/browser-page";
import { EmptyState, PageHero, Panel, StatusPill } from "@/components/kit";
import type { VideoJobLesson, VideoProcessing } from "@/lib/super-api";

type Job = VideoProcessing["jobs"][number];
const STATE: Record<
  Job["state"],
  { label: string; tone: "success" | "warning" | "neutral" | "danger" }
> = {
  active: { label: "Transcoding", tone: "warning" },
  waiting: { label: "Queued", tone: "neutral" },
  prioritized: { label: "Queued", tone: "neutral" },
  delayed: { label: "Waiting for a slot", tone: "neutral" },
  failed: { label: "Failed", tone: "danger" },
  completed: { label: "Done", tone: "success" },
};
const when = (iso: string | null) =>
  iso
    ? new Intl.DateTimeFormat("en-IN", {
        dateStyle: "medium",
        timeStyle: "short",
        timeZone: "Asia/Kolkata",
      }).format(new Date(iso))
    : "–";
const mins = (ms: number) =>
  ms < 60_000
    ? `${Math.max(1, Math.round(ms / 1000))} s`
    : ms < 3_600_000
      ? `${Math.round(ms / 60_000)} min`
      : `${(ms / 3_600_000).toFixed(1)} h`;

function LessonCell({ lesson }: { lesson: VideoJobLesson | null }) {
  if (!lesson) return <span className="text-ink-3">Unknown lesson</span>;
  return (
    <span className="min-w-0">
      <Link
        href={`/app/lessons/${lesson.id}`}
        className="block truncate font-medium text-ink hover:underline"
      >
        {lesson.title ?? `Lesson ${lesson.id}`}
      </Link>
      <span className="block truncate text-xs text-ink-3">
        {[lesson.subject, lesson.chapter].filter(Boolean).join(" · ") ||
          "Deleted or moved"}
      </span>
    </span>
  );
}

/** not in legacy (2026-11-29): lesson-video transcodes, for super admins and content managers. Loaded in the browser (2026-11-30). */
export function VideoProcessingClient() {
  const {
    data: v,
    gate,
    reload,
  } = usePageData<VideoProcessing>(
    "/super/video-processing",
    {},
    "video processing",
  );
  const busy =
    !!v &&
    (v.summary.active + v.summary.waiting + v.summary.delayed > 0 ||
      v.lessons.some((l) => l.status === "processing"));
  // Reload every 15 s while videos are being processed and the tab is visible.
  useEffect(() => {
    if (!busy) return;
    const id = setInterval(
      () => document.visibilityState === "visible" && void reload(),
      15_000,
    );
    return () => clearInterval(id);
  }, [busy, reload]);
  if (gate || !v) return gate;
  const s = v.summary;
  const running = s.active + s.waiting + s.delayed;
  const inFlight = v.jobs.filter(
    (j) => j.state !== "completed" && j.state !== "failed",
  );
  const finished = v.jobs
    .filter((j) => j.state === "completed" || j.state === "failed")
    .slice(0, 30);
  // Lessons stuck in "processing" with no job at all (queue down, or inline mode).
  const queuedLessons = new Set(inFlight.map((j) => j.lesson?.id));
  const orphans = v.lessons.filter(
    (l) => l.status === "processing" && !queuedLessons.has(l.id),
  );
  const failedLessons = v.lessons.filter((l) => l.status === "failed");
  const workerHint =
    v.mode === "inline"
      ? "no Redis: jobs run in the API"
      : v.workers === null
        ? "count unavailable"
        : v.workers
          ? "connected"
          : "none connected";

  return (
    <div className="space-y-6">
      <PageHero
        eyebrow="System"
        title="Video processing"
        subtitle={
          running
            ? `${running} video${running === 1 ? "" : "s"} in the queue. This page refreshes every 15 seconds.`
            : "Nothing is being processed."
        }
        chips={[
          {
            label: v.mode === "queue" ? "Queue (Redis)" : "Inline (no Redis)",
            tone: v.mode === "queue" ? "brand" : "warning",
          },
          {
            label: `Up to ${v.slots.video} of ${v.slots.concurrency} worker slots for videos`,
          },
          {
            label: `Limits: ${v.limits.max_minutes / 60} h, ${v.limits.max_resolution}`,
          },
        ]}
        stats={[
          {
            label: "Transcoding",
            value: s.active,
            hint: `of ${v.slots.video} video slots`,
          },
          {
            label: "Queued",
            value: s.waiting + s.delayed,
            hint: s.delayed
              ? `${s.delayed} waiting for a free slot`
              : "waiting to start",
          },
          {
            label: "Done, 24 h",
            value: s.completed_24h,
            hint:
              s.avg_run_minutes == null
                ? "no recent runs"
                : `about ${s.avg_run_minutes} min each`,
          },
          {
            label: "Failed",
            value: s.lessons_failed,
            hint: "lessons need a new upload",
          },
          { label: "Workers", value: v.workers ?? "–", hint: workerHint },
        ]}
      />

      {(v.queue_error ||
        (v.mode === "queue" && v.workers === 0 && running > 0)) && (
        <Panel>
          <p className="text-sm text-danger">
            {v.queue_error
              ? `The queue can't be read: ${v.queue_error}`
              : "No worker is connected, so queued videos won't start. Check the worker host (pm2 status)."}
          </p>
        </Panel>
      )}

      <Panel
        title="In progress"
        subtitle="Transcoding now, and waiting their turn"
        flush
      >
        {inFlight.length || orphans.length ? (
          <ul className="divide-y divide-line text-sm">
            {inFlight.map((j) => (
              <li key={j.id} className="flex items-center gap-4 px-5 py-3">
                <span className="min-w-0 flex-1">
                  <LessonCell lesson={j.lesson} />
                </span>
                <span className="hidden text-xs text-ink-3 sm:block">
                  {j.state === "active" && j.started_at
                    ? `Started ${when(j.started_at)}`
                    : `Queued ${when(j.added_at)}`}
                  {j.attempts_made > 0 &&
                    ` · attempt ${j.attempts_made + 1} of ${j.attempts}`}
                </span>
                <StatusPill tone={STATE[j.state].tone}>
                  {STATE[j.state].label}
                </StatusPill>
              </li>
            ))}
            {orphans.map((l) => (
              <li
                key={`l-${l.id}`}
                className="flex items-center gap-4 px-5 py-3"
              >
                <span className="min-w-0 flex-1">
                  <LessonCell lesson={l} />
                </span>
                <span className="hidden text-xs text-ink-3 sm:block">
                  Uploaded {when(l.updated_at)}
                </span>
                <StatusPill tone="neutral">
                  {v.mode === "queue" ? "Not queued yet" : "Processing"}
                </StatusPill>
              </li>
            ))}
          </ul>
        ) : (
          <EmptyState
            icon="🎞️"
            title="No videos in the queue"
            hint="Uploaded lesson videos appear here while they are converted for streaming."
          />
        )}
      </Panel>

      <div className="grid items-start gap-6 [&>*]:min-w-0 lg:grid-cols-2">
        <Panel
          title="Failed lessons"
          subtitle="The original was removed: upload the video again"
          flush
        >
          {failedLessons.length ? (
            <ul className="divide-y divide-line text-sm">
              {failedLessons.map((l) => {
                const why = v.jobs.find(
                  (j) => j.state === "failed" && j.lesson?.id === l.id,
                )?.error;
                return (
                  <li key={l.id} className="space-y-1 px-5 py-3">
                    <LessonCell lesson={l} />
                    {why && <p className="text-xs text-danger">{why}</p>}
                  </li>
                );
              })}
            </ul>
          ) : (
            <EmptyState icon="✅" title="No failed videos" />
          )}
        </Panel>

        <Panel
          title="Recent runs"
          subtitle="Kept 24 hours (done) and 14 days (failed)"
          flush
        >
          {finished.length ? (
            <ul className="divide-y divide-line text-sm">
              {finished.map((j) => (
                <li key={j.id} className="flex items-center gap-4 px-5 py-3">
                  <span className="min-w-0 flex-1">
                    <LessonCell lesson={j.lesson} />
                    {j.state === "failed" && j.error && (
                      <span
                        className="block truncate text-xs text-danger"
                        title={j.error}
                      >
                        {j.error}
                      </span>
                    )}
                  </span>
                  <span className="hidden text-right text-xs text-ink-3 sm:block">
                    {when(j.finished_at)}
                    {j.run_ms != null && (
                      <>
                        <br />
                        {mins(j.run_ms)}
                      </>
                    )}
                  </span>
                  <StatusPill tone={STATE[j.state].tone}>
                    {STATE[j.state].label}
                  </StatusPill>
                </li>
              ))}
            </ul>
          ) : (
            <EmptyState
              icon="🕘"
              title={
                v.mode === "queue"
                  ? "No recent runs"
                  : "Run history needs Redis"
              }
              hint={
                v.mode === "queue"
                  ? undefined
                  : "Without REDIS_URL videos are processed inside the API and no history is kept."
              }
            />
          )}
        </Panel>
      </div>
    </div>
  );
}
