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
  rowClass,
  rowLinkClass,
  tintTile,
} from "@/components/kit";
import type { Chapter, Subject } from "@/lib/student-api";
import { RowArrow, plural } from "../../parts";
import { usePageData } from "@/components/browser-page";
import { NotesViewer } from "@/components/notes/notes-viewer";

/** 2026-11-30: loaded in the browser (not in legacy). */
export function SubjectClient() {
  // useParams keeps non-ASCII slugs percent-encoded: decode before re-encoding (Hindi lesson slugs 404ed).
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const { data, gate } = usePageData<{ subject: Subject; chapters: Chapter[] }>(
    `/student/subjects/${encodeURIComponent(decodeURIComponent(id))}`,
    {},
    "this subject",
  );
  const slug = data?.subject.url_slug;
  // Old numeric links go to the slug URL (lib/canonical.ts did this on the server).
  useEffect(() => {
    if (slug && /^\d+$/.test(id))
      router.replace(`/app/subjects/${encodeURIComponent(slug)}`);
  }, [slug, id, router]);
  if (gate || !data) return gate;
  const { subject, chapters } = data;
  const accent = subject.color || "var(--primary-dark)";
  const lessons = chapters.reduce((n, c) => n + (c.lessons_count ?? 0), 0);
  const c = subject.completion;

  return (
    <div className="space-y-6">
      <Trail
        items={[
          { href: "/app/subjects", label: "Subjects" },
          { label: subject.name },
        ]}
      />
      <PageHero
        icon={subject.icon ?? "📘"}
        accent={accent}
        eyebrow={subject.grade ? `Grade ${subject.grade}` : "Subject"}
        title={subject.name}
        subtitle={subject.description ?? undefined}
        stats={[
          { label: "Chapters", value: chapters.length },
          { label: "Lessons", value: c?.lessons_total ?? lessons },
          ...(c
            ? [
                {
                  label: "Completed",
                  value: `${c.lessons_completed}/${c.lessons_total}`,
                  hint: c.lessons_completed
                    ? "lessons done"
                    : "start with chapter 1",
                },
              ]
            : []),
        ]}
        aside={
          c ? (
            <ProgressRing
              value={c.lessons_total ? c.percent : null}
              label="Your progress"
              size={76}
              color={accent}
            />
          ) : undefined
        }
      />

      <Panel
        title="Chapters"
        subtitle={
          chapters.length
            ? `${plural(chapters.length, "chapter")} in learning order`
            : undefined
        }
        flush
      >
        {chapters.length ? (
          <ol className="divide-y divide-line">
            {chapters.map((ch, i) => (
              <li key={ch.id} className={rowClass}>
                <span
                  aria-hidden
                  className="grid size-10 shrink-0 place-items-center rounded-xl text-sm font-semibold tabular-nums ring-1 ring-line"
                  style={tintTile(subject.color)}
                >
                  {i + 1}
                </span>
                <div className="min-w-0 flex-1">
                  <Link
                    href={`/app/chapters/${ch.url_slug ?? ch.id}`}
                    className={rowLinkClass}
                  >
                    {ch.title}
                  </Link>
                  {ch.description && (
                    <p className="mt-0.5 line-clamp-2 text-[13px] text-ink-2">
                      {ch.description}
                    </p>
                  )}
                  <p
                    className={`mt-1 text-xs ${ch.lessons_count ? "text-ink-3" : "font-medium text-warning"}`}
                  >
                    {ch.lessons_count
                      ? plural(ch.lessons_count, "lesson")
                      : "No lessons yet"}
                  </p>
                </div>
                <RowArrow />
              </li>
            ))}
          </ol>
        ) : (
          <EmptyState
            icon="📖"
            title="No chapters yet"
            hint="No chapters have been published for this subject yet."
          />
        )}
      </Panel>
      {/* not in legacy (2026-12-05): the class's study notes for this subject. */}
      <NotesViewer path="/student/notes" filter={{ subject_id: subject.id }} compact hideWhenEmpty />
    </div>
  );
}
