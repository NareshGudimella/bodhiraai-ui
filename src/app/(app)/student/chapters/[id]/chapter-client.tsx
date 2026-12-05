"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useEffect } from "react";
import { ProgressRing } from "@/components/charts/ProgressRing";
import {
  EmptyState,
  PageHero,
  Panel,
  Trail,
  heroPrimary,
  rowClass,
  rowLinkClass,
} from "@/components/kit";
import { useShell } from "@/components/client-shell";
import type { studentApi } from "@/lib/student-api";
import { CHECK, DOC, Icon, PLAY, RowArrow, plural } from "../../parts";
import { ChapterQuizView } from "../../chapter-quiz-view";
import { usePageData } from "@/components/browser-page";
import { NotesViewer } from "@/components/notes/notes-viewer";

const TYPE_ICON: Record<string, string> = { video: PLAY, pdf: DOC, text: DOC };

/** 2026-11-30: loaded in the browser (not in legacy). */
export function ChapterClient() {
  // useParams keeps non-ASCII slugs percent-encoded: decode before re-encoding (Hindi lesson slugs 404ed).
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const { t } = useShell();
  const { data, gate } = usePageData<
    Awaited<ReturnType<typeof studentApi.chapterLessons>>
  >(`/student/chapters/${encodeURIComponent(decodeURIComponent(id))}/lessons`, {}, "this chapter");
  const slug = data?.chapter.url_slug;
  // Old numeric links go to the slug URL (lib/canonical.ts did this on the server).
  useEffect(() => {
    if (slug && /^\d+$/.test(id))
      router.replace(`/app/chapters/${encodeURIComponent(slug)}`);
  }, [slug, id, router]);
  if (gate || !data) return gate;
  const { chapter, lessons, quiz_state } = data;
  const done = new Set(quiz_state.completed_ids);
  const finished = lessons.filter((l) => done.has(l.id)).length;
  const next = lessons.find((l) => !done.has(l.id));
  const subjectHref = `/app/subjects/${chapter.subject_slug ?? chapter.subject_id}`;

  return (
    <div className="space-y-6">
      <Trail
        items={[
          { href: "/app/subjects", label: "Subjects" },
          { href: subjectHref, label: "Chapters" },
          { label: chapter.title },
        ]}
      />
      <PageHero
        eyebrow="Chapter"
        title={chapter.title}
        subtitle={
          !lessons.length
            ? undefined
            : finished === lessons.length
              ? "Every lesson done. Great work! 🎉"
              : `${finished} of ${plural(lessons.length, "lesson")} complete`
        }
        actions={
          next ? (
            <Link
              href={`/app/lessons/${next.url_slug ?? next.id}`}
              className={heroPrimary}
            >
              ▶ {finished ? "Continue" : "Start"}
            </Link>
          ) : undefined
        }
        stats={[
          { label: "Lessons", value: lessons.length },
          { label: "Completed", value: finished },
        ]}
        aside={
          <ProgressRing
            value={
              lessons.length
                ? Math.round((finished / lessons.length) * 100)
                : null
            }
            label="Chapter progress"
            size={76}
          />
        }
      />

      <Panel
        title="Lessons"
        subtitle={
          lessons.length
            ? "In order. Finish them all to unlock the chapter test."
            : undefined
        }
        flush
      >
        {lessons.length ? (
          <ol className="divide-y divide-line">
            {lessons.map((l, i) => {
              const isDone = done.has(l.id);
              const isNext = l.id === next?.id;
              return (
                <li
                  key={l.id}
                  className={`${rowClass.replace("items-start", "items-center")} ${isNext ? "bg-primary-light/50" : ""}`}
                >
                  <span
                    aria-hidden
                    className={`grid size-10 shrink-0 place-items-center rounded-xl ring-1 ${isDone ? "bg-success/10 text-success ring-success/25" : isNext ? "bg-brand text-on-brand ring-brand" : "bg-page text-ink-2 ring-line"}`}
                  >
                    <Icon d={isDone ? CHECK : (TYPE_ICON[l.type] ?? PLAY)} />
                  </span>
                  <div className="min-w-0 flex-1">
                    <Link
                      href={`/app/lessons/${l.url_slug ?? l.id}`}
                      className={rowLinkClass}
                    >
                      <span className="mr-1.5 text-ink-3 tabular-nums">
                        {i + 1}.
                      </span>
                      {l.title}
                    </Link>
                    <p className="text-xs capitalize text-ink-3">
                      {l.type}
                      {l.duration_sec > 0 && ` · ${l.duration_label}`}
                    </p>
                  </div>
                  {l.is_free && (
                    <span className="rounded-full bg-primary-light px-2 py-0.5 text-xs font-medium text-ink-2 ring-1 ring-inset ring-line">
                      Free
                    </span>
                  )}
                  {isDone ? (
                    <span className="hidden text-xs font-medium text-success sm:inline">
                      Completed
                    </span>
                  ) : isNext ? (
                    <span className="hidden text-xs font-semibold text-primary-dark sm:inline">
                      Up next
                    </span>
                  ) : null}
                  <RowArrow />
                </li>
              );
            })}
          </ol>
        ) : (
          <EmptyState
            icon="🎬"
            title="No lessons yet"
            hint="No lessons have been published in this chapter yet."
          />
        )}
      </Panel>
      {/* not in legacy (2026-12-05): the class's study notes for this chapter. */}
      <NotesViewer path="/student/notes" filter={{ chapter_id: chapter.id }} compact hideWhenEmpty />
      <ChapterQuizView state={quiz_state} t={t} />
    </div>
  );
}
