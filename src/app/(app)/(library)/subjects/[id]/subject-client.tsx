"use client";

import Link from "next/link";
import type { CSSProperties, ReactNode } from "react";
import { ProgressRing } from "@/components/charts/ProgressRing";
import { useParams, useSearchParams } from "next/navigation";
import {
  PageSkeleton,
  usePageData,
  useCanonical,
} from "@/components/browser-page";
import { useBrowserData } from "@/lib/use-browser-data";
import type { contentApi } from "@/lib/content-api";
import { boardPath, syllabusPath } from "@/lib/boards";
import type { Board, superApi } from "@/lib/super-api";
import { NewChapterButton } from "./chapter-form";

// 2026-11-30: loaded in the browser (not in legacy)
type Detail = Awaited<ReturnType<typeof contentApi.subject>>;
type Library = Awaited<ReturnType<typeof contentApi.library>>;
const plural = (n: number, one: string, many = `${one}s`) =>
  `${n} ${n === 1 ? one : many}`;
const STATUSES = [
  ["", "All"],
  ["published", "Published"],
  ["draft", "Drafts"],
] as const;

/** not in legacy layout: one subject with its chapters (outline), figures, details and the new-chapter form. */
export function SubjectClient() {
  const { id = "" } = useParams<{ id: string }>();
  const sp = useSearchParams();
  const status =
    sp.get("status") === "published" || sp.get("status") === "draft"
      ? (sp.get("status") as "published" | "draft")
      : "";
  const path = `/content/subjects/${encodeURIComponent(id)}`;
  const det = usePageData<Detail>(path, {}, "this subject");
  // Extras: the quiz count, syllabus and board names. Without them the page still shows the subject.
  const lib = useBrowserData<Library>("/content");
  const syl =
    useBrowserData<Awaited<ReturnType<typeof superApi.syllabi>>>(
      "/super/syllabi",
    );
  const bds = useBrowserData<Board[]>("/super/boards");
  useCanonical(id, det.data?.subject.url_slug, "/app/subjects");
  if (
    det.gate ||
    !det.data ||
    (!lib.data && !lib.error) ||
    (!syl.data && !syl.error) ||
    (!bds.data && !bds.error)
  )
    return det.gate ?? <PageSkeleton />;
  const { subject: s, chapters } = det.data;
  const library = lib.data;
  const syllabi = syl.data ?? [];
  const boards = bds.data ?? [];
  const syllabus = syllabi.find((y) => y.id === s.syllabus_id);
  const board = syllabus
    ? boards.find((b) => b.code.toLowerCase() === syllabus.board.toLowerCase())
    : undefined;
  const quizzes =
    library?.subjects.find((x) => x.id === s.id)?.quizzes_count ?? 0;
  const ordered = chapters.toSorted(
    (a, b) => a.sort_order - b.sort_order || a.id - b.id,
  );
  const published = ordered.filter((c) => c.is_published).length;
  const lessons = ordered.reduce((n, c) => n + c.lessons_count, 0);
  const shown = ordered.filter(
    (c) => !status || (status === "published") === c.is_published,
  );
  const readiness = ordered.length
    ? Math.round((published / ordered.length) * 100)
    : null;
  const accent = s.color || "var(--primary)";
  const tile: CSSProperties = {
    background: `color-mix(in srgb, ${accent} 18%, var(--card))`,
    color: accent,
  };
  const here = `/app/subjects/${s.url_slug ?? s.id}`;
  const libraryFilter = (q: Record<string, string>) =>
    `/app/subjects?${new URLSearchParams(q)}`;

  const stats: [string, string | number, string][] = [
    [
      "Chapters",
      ordered.length,
      `${published} published · ${ordered.length - published} draft`,
    ],
    [
      "Lessons",
      lessons,
      ordered.length
        ? `≈ ${(lessons / ordered.length).toFixed(1)} per chapter`
        : "add a chapter first",
    ],
    [
      "Tests",
      quizzes,
      s.school_id ? "by the institution's teachers" : "on this subject",
    ],
  ];
  const nextPosition = (ordered.at(-1)?.sort_order ?? 0) + 1;
  const details: [string, ReactNode][] = [
    [
      "Board",
      board ? (
        <Link href={boardPath(board.code)} className="hover:underline">
          {board.name}
        </Link>
      ) : (
        "—"
      ),
    ],
    [
      "Syllabus",
      syllabus ? (
        <Link href={syllabusPath(syllabus)} className="hover:underline">
          {syllabus.name}
        </Link>
      ) : (
        "Not linked"
      ),
    ],
    ["Source", s.school_id ? "Institution subject" : "Platform library"],
    [
      "URL",
      <code key="u" className="break-all text-[12px]">
        {here}
      </code>,
    ],
  ];

  return (
    <div className="space-y-6">
      <nav
        aria-label="Path"
        className="flex flex-wrap items-center gap-1.5 text-sm text-ink-3"
      >
        <Link href="/app/subjects" className="hover:text-ink hover:underline">
          Subjects
        </Link>
        {board && (
          <>
            <span aria-hidden>›</span>
            <Link
              href={libraryFilter({ board: board.code.toLowerCase() })}
              className="hover:text-ink hover:underline"
            >
              {board.code}
            </Link>
          </>
        )}
        {s.grade && (
          <>
            <span aria-hidden>›</span>
            <Link
              href={libraryFilter({
                ...(board && { board: board.code.toLowerCase() }),
                grade: s.grade,
              })}
              className="hover:text-ink hover:underline"
            >
              Class {s.grade}
            </Link>
          </>
        )}
        <span aria-hidden>›</span>
        <span aria-current="page" className="font-medium text-ink">
          {s.name}
        </span>
      </nav>

      {/* Hero */}
      <header className="relative overflow-hidden rounded-2xl bg-card shadow-card ring-1 ring-line">
        <div
          aria-hidden
          className="absolute inset-0"
          style={{
            background: `linear-gradient(120deg, color-mix(in srgb, ${accent} 16%, transparent) 0%, transparent 55%)`,
          }}
        />
        <div className="relative flex flex-wrap items-start gap-5 p-6">
          <span
            aria-hidden
            className="grid size-20 shrink-0 place-items-center rounded-2xl text-4xl shadow-sm ring-1 ring-line"
            style={tile}
          >
            {s.icon || "📘"}
          </span>
          <div className="min-w-0 flex-1 basis-64">
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-ink-3">
              {s.school_id ? "Institution subject" : "Platform subject"}
            </p>
            <h1 className="mt-1 text-2xl font-semibold tracking-tight text-ink sm:text-[28px]">
              {s.name}
            </h1>
            <div className="mt-2 flex flex-wrap gap-1.5 text-xs">
              {board && (
                <span className="rounded-full bg-brand px-2.5 py-0.5 font-semibold text-on-brand">
                  {board.code}
                </span>
              )}
              {s.grade && (
                <span className="rounded-full bg-primary-light px-2.5 py-0.5 font-medium text-ink-2 ring-1 ring-inset ring-line">
                  Class {s.grade}
                </span>
              )}
              {syllabus && (
                <span className="rounded-full bg-card px-2.5 py-0.5 font-medium text-ink-2 ring-1 ring-inset ring-line">
                  {syllabus.name}
                </span>
              )}
              <span
                className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 font-medium ring-1 ring-inset ${s.is_active ? "bg-success/10 text-success ring-success/25" : "bg-line text-ink-2 ring-line"}`}
              >
                <span
                  aria-hidden
                  className={`size-1.5 rounded-full ${s.is_active ? "bg-success" : "bg-ink-3"}`}
                />
                {s.is_active ? "Visible" : "Hidden"}
              </span>
            </div>
            {s.description && (
              <p className="mt-3 max-w-3xl text-sm leading-relaxed text-ink-2">
                {s.description}
              </p>
            )}
            <dl className="mt-4 grid gap-x-8 gap-y-2 text-sm sm:grid-cols-2 xl:flex xl:flex-wrap">
              {details.map(([label, value]) => (
                <div key={label} className="min-w-0">
                  <dt className="text-[11px] font-medium uppercase tracking-wide text-ink-3">
                    {label}
                  </dt>
                  <dd className="min-w-0 text-ink">{value}</dd>
                </div>
              ))}
            </dl>
          </div>
          <div className="flex shrink-0 flex-wrap gap-2">
            {syllabus && (
              <Link
                href={syllabusPath(syllabus)}
                className="rounded-lg bg-card px-3 py-2 text-sm font-medium text-ink ring-1 ring-line transition hover:bg-primary-light"
              >
                Open in Curriculum
              </Link>
            )}
            <NewChapterButton
              subjectId={s.id}
              nextPosition={nextPosition}
              onSaved={() => void det.reload()}
              className="rounded-lg bg-brand px-3 py-2 text-sm font-semibold text-on-brand transition hover:bg-brand-mid"
            />
          </div>
        </div>
        <div className="relative grid grid-cols-2 border-t border-line sm:grid-cols-[repeat(3,minmax(0,1fr))_auto]">
          {stats.map(([label, value, hint], i) => (
            <div
              key={label}
              className={`px-5 py-4 sm:px-6 ${i === 1 ? "border-l border-line" : i === 2 ? "border-t border-line sm:border-l sm:border-t-0" : ""}`}
            >
              <p className="text-xs font-medium text-ink-3">{label}</p>
              <p className="mt-0.5 text-2xl font-semibold tabular-nums tracking-tight text-ink">
                {value}
              </p>
              <p className="text-[11px] text-ink-3">{hint}</p>
            </div>
          ))}
          <div className="flex items-center justify-center border-l border-t border-line px-6 py-3 sm:border-t-0">
            <ProgressRing
              value={readiness}
              label="Chapters published"
              size={76}
              color={accent}
            />
          </div>
        </div>
      </header>

      {/* Chapter outline */}
      <section
        aria-labelledby="chapters-title"
        className="overflow-hidden rounded-2xl bg-card shadow-card ring-1 ring-line"
      >
        <header className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-5 py-4">
          <div>
            <h2
              id="chapters-title"
              className="text-base font-semibold text-ink"
            >
              Chapters
            </h2>
            <p className="text-xs text-ink-3">
              In teaching order. Open a chapter to manage its lessons.
            </p>
          </div>
          <nav
            aria-label="Chapter status"
            className="flex rounded-lg bg-page p-0.5 ring-1 ring-inset ring-line"
          >
            {STATUSES.map(([v, label]) => {
              const n = v
                ? ordered.filter((c) => (v === "published") === c.is_published)
                    .length
                : ordered.length;
              const on = status === v;
              return (
                <Link
                  key={v || "all"}
                  href={v ? `${here}?status=${v}` : here}
                  aria-current={on ? "page" : undefined}
                  scroll={false}
                  className={`rounded-md px-2.5 py-1 text-[13px] font-medium transition ${on ? "bg-card text-ink shadow-xs ring-1 ring-line" : "text-ink-2 hover:text-ink"}`}
                >
                  {label} <span className="tabular-nums opacity-60">{n}</span>
                </Link>
              );
            })}
          </nav>
        </header>
        {shown.length ? (
          <ol className="divide-y divide-line">
            {shown.map((c) => {
              const n = ordered.indexOf(c) + 1;
              return (
                <li
                  key={c.id}
                  className="group relative flex items-start gap-4 px-5 py-4 transition hover:bg-primary-light/40"
                >
                  <span
                    aria-hidden
                    className="grid size-9 shrink-0 place-items-center rounded-lg text-sm font-semibold tabular-nums"
                    style={tile}
                  >
                    {n}
                  </span>
                  <div className="min-w-0 flex-1">
                    <Link
                      href={`/app/chapters/${c.url_slug ?? c.id}`}
                      className="font-medium text-ink after:absolute after:inset-0 group-hover:underline"
                    >
                      {c.title}
                    </Link>
                    {c.description && (
                      <p className="mt-0.5 line-clamp-2 text-[13px] text-ink-2">
                        {c.description}
                      </p>
                    )}
                    <p className="mt-1.5 flex flex-wrap items-center gap-3 text-xs text-ink-3">
                      <span
                        className={
                          c.lessons_count ? "" : "font-medium text-warning"
                        }
                      >
                        {c.lessons_count
                          ? plural(c.lessons_count, "lesson")
                          : "No lessons yet"}
                      </span>
                      <span>Position {c.sort_order}</span>
                    </p>
                  </div>
                  <span
                    className={`shrink-0 rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset ${c.is_published ? "bg-success/10 text-success ring-success/25" : "bg-warning-light text-warning ring-warning/25"}`}
                  >
                    {c.is_published ? "Published" : "Draft"}
                  </span>
                  <svg
                    aria-hidden
                    viewBox="0 0 20 20"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.8"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    className="mt-0.5 size-4 shrink-0 text-ink-3 transition group-hover:translate-x-0.5 group-hover:text-ink"
                  >
                    <path d="M7.5 5l5 5-5 5" />
                  </svg>
                </li>
              );
            })}
          </ol>
        ) : (
          <div className="px-6 py-14 text-center">
            <p className="text-sm font-medium text-ink">
              {ordered.length
                ? `No ${status === "draft" ? "draft" : "published"} chapters`
                : "No chapters yet"}
            </p>
            <p className="mt-1 text-xs text-ink-3">
              {ordered.length
                ? "Try another tab."
                : "Start with the first chapter of this subject."}
            </p>
            {!ordered.length && (
              <NewChapterButton
                subjectId={s.id}
                nextPosition={nextPosition}
                onSaved={() => void det.reload()}
                className="mt-4 rounded-lg bg-brand px-3 py-2 text-sm font-semibold text-on-brand hover:bg-brand-mid"
              />
            )}
          </div>
        )}
      </section>
    </div>
  );
}
