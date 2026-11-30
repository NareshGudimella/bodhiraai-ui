"use client";

import Link from "next/link";
import { notFound, useParams, useRouter } from "next/navigation";
import { useEffect, type CSSProperties } from "react";
import { usePageData } from "@/components/browser-page";
import { ModalButton } from "@/components/kit-dialog";
import { Pill, buttonClass, secondaryButtonClass } from "@/components/ui";
import { deleteSyllabus, deleteSyllabusSubject } from "@/lib/super-actions";
import type { superApi } from "@/lib/super-api";
import {
  boardPath,
  classPath,
  newSyllabusHref,
  syllabusPath,
  variantLabel,
  variantSeg,
} from "@/lib/boards";
import { ConfirmButton } from "@/components/confirm-button";
import { SettingsPanel } from "./settings-panel";
import { SubjectForm } from "./subject-form";
import {
  findLegacySyllabus,
  useBoardsAndSyllabi,
  useCurriculum,
} from "../../../use-curriculum";

// 2026-11-30: loaded in the browser (not in legacy)
type Detail = Awaited<ReturnType<typeof superApi.syllabus>>;

/** The subject's own colour as a soft tile (any CSS colour the API stored; falls back to the brand tone). */
const tile = (color: string | null): CSSProperties => ({
  background: `color-mix(in srgb, ${color || "var(--primary)"} 16%, transparent)`,
  color: color || "var(--primary-dark)",
});

/** not in legacy: one syllabus at /super/curriculum/<board>/<class>/<year-term>; subjects first, settings on the side. */
export function SyllabusClient() {
  const {
    board: boardParam = "",
    grade: gradeParam = "",
    syllabus: variant = "",
  } = useParams<{ board: string; grade: string; syllabus: string }>();
  const router = useRouter();
  const legacy = gradeParam === "subjects"; // old link /super/curriculum/<syllabus>/subjects/<subject> (and /super/syllabi/... via next.config)
  const lists = useBoardsAndSyllabi();
  const c = useCurriculum(legacy ? "" : boardParam, gradeParam, variant);
  const row = c.ready ? c.row : undefined;
  const detail = usePageData<Detail>(
    row ? `/super/syllabi/${row.id}` : null,
    {},
    "this syllabus",
  );
  const old =
    legacy && lists.syllabi
      ? findLegacySyllabus(lists.syllabi, boardParam)
      : undefined;
  const target = old
    ? `${syllabusPath(old)}/subjects/${encodeURIComponent(variant)}`
    : row && variantSeg(row) !== variant
      ? syllabusPath(row)
      : null;
  useEffect(() => {
    if (target) router.replace(target);
  }, [target, router]);
  if (legacy) return lists.gate ?? (old ? null : notFound());
  if (!c.ready) return c.gate;
  const { board, grade, rows, boards, syllabi, reload: reloadLists } = c;
  if (!board || !grade || !row) notFound();
  if (target) return null;
  if (!detail.data) return detail.gate;
  const reload = () => {
    void detail.reload();
    reloadLists();
  };
  const { syllabus: s, subjects } = detail.data;
  const chapters = subjects.reduce((n, x) => n + x.chapters_count, 0);
  const here = syllabusPath(s);
  const stats: [string, number, string][] = [
    ["Subjects", subjects.length, "in the platform library"],
    ["Chapters", chapters, "across all subjects"],
    ["Institutions", row.schools_count, "using this syllabus"],
    [
      "Institution subjects",
      Math.max(0, row.subjects_count - subjects.length),
      "copied by institutions",
    ],
  ];

  return (
    <div className="space-y-6">
      <title>{`${s.name} · Bodhira`}</title>
      <nav
        aria-label="Curriculum path"
        className="flex flex-wrap items-center gap-1.5 text-sm text-ink-3"
      >
        <Link href="/app/curriculum" className="hover:text-ink hover:underline">
          Curriculum
        </Link>
        <span aria-hidden>›</span>
        <Link
          href={boardPath(board.code)}
          className="hover:text-ink hover:underline"
        >
          {board.code}
        </Link>
        <span aria-hidden>›</span>
        <Link
          href={classPath(board.code, grade)}
          className="hover:text-ink hover:underline"
        >
          Class {grade}
        </Link>
        <span aria-hidden>›</span>
        <span aria-current="page" className="font-medium text-ink">
          {variantLabel(s)}
        </span>
      </nav>

      <header className="overflow-hidden rounded-card bg-card shadow-card ring-1 ring-line">
        <div className="flex flex-wrap items-start gap-5 bg-gradient-to-br from-primary-light/70 to-transparent p-6">
          <div
            aria-hidden
            className="hidden size-16 shrink-0 sm:grid place-items-center rounded-2xl bg-brand text-center text-on-brand shadow-sm"
          >
            <span className="text-[10px] font-semibold uppercase tracking-wider opacity-80">
              Class
            </span>
            <span className="-mt-3 text-2xl font-bold tabular-nums">
              {grade}
            </span>
          </div>
          <div className="min-w-0 flex-1 basis-56">
            <h1 className="text-2xl font-semibold tracking-tight text-ink">
              {s.name}
            </h1>
            <p className="mt-1 text-sm text-ink-2">{board.name}</p>
            <div className="mt-3 flex flex-wrap gap-1.5">
              <Pill tone={s.is_active ? "success" : "neutral"}>
                {s.is_active ? "Active" : "Inactive"}
              </Pill>
              {s.academic_year && <Pill>{s.academic_year}</Pill>}
              {s.term && <Pill>{s.term}</Pill>}
              {!s.academic_year && !s.term && (
                <Pill>Not tied to a year or term</Pill>
              )}
            </div>
            {s.description && (
              <p className="mt-3 max-w-3xl text-sm text-ink-2">
                {s.description}
              </p>
            )}
          </div>
          <ConfirmButton
            action={deleteSyllabus.bind(null, s.id)}
            message={`Delete ${s.name}? Its subjects lose their syllabus.`}
            className={`${secondaryButtonClass} text-danger hover:bg-danger-light`}
          >
            Delete
          </ConfirmButton>
        </div>
        <dl className="grid grid-cols-2 border-t border-line lg:grid-cols-4">
          {stats.map(([label, value, hint], i) => (
            <div
              key={label}
              className={`p-4 ${i % 2 ? "border-l border-line" : ""} ${i > 1 ? "border-t border-line lg:border-t-0" : ""} ${i === 2 ? "lg:border-l" : ""}`}
            >
              <dt className="text-xs font-medium text-ink-2">{label}</dt>
              <dd className="mt-1 text-2xl font-semibold tabular-nums tracking-tight text-ink">
                {value}
              </dd>
              <dd className="text-xs text-ink-3">{hint}</dd>
            </div>
          ))}
        </dl>
      </header>

      {/* The other years and terms of this board and class, one click away. */}
      <nav
        aria-label="Years and terms"
        className="flex flex-wrap items-center gap-2"
      >
        <span className="mr-1 text-xs font-semibold uppercase tracking-wide text-ink-3">
          Class {grade} versions
        </span>
        {rows.map((r) => {
          const path = syllabusPath(r);
          const on = path === here;
          return (
            <Link
              key={r.id}
              href={path}
              aria-current={on ? "page" : undefined}
              className={`rounded-full px-3 py-1 text-xs font-medium ring-1 ring-inset transition ${on ? "bg-brand text-on-brand ring-brand" : "bg-card text-ink-2 ring-line hover:bg-primary-light"}`}
            >
              {variantLabel(r)}
            </Link>
          );
        })}
        {board.is_active && (
          <Link
            href={newSyllabusHref(board.code, grade)}
            className="rounded-full border border-dashed border-line px-3 py-1 text-xs font-medium text-ink-3 hover:border-primary hover:text-ink"
          >
            + Year or term
          </Link>
        )}
      </nav>

      <div className="grid gap-6 [&>*]:min-w-0 xl:grid-cols-[minmax(0,1fr)_400px]">
        <section aria-labelledby="subjects-title" className="space-y-4">
          <div className="flex items-center justify-between gap-3">
            <h2
              id="subjects-title"
              className="text-base font-semibold text-ink"
            >
              Subjects{" "}
              <span className="font-normal text-ink-3">
                · {subjects.length}
              </span>
            </h2>
            <div className="flex items-center gap-3">
              {subjects.length > 0 && (
                <p className="hidden text-xs text-ink-3 sm:block">
                  Open a subject to manage its chapters.
                </p>
              )}
              <ModalButton
                label="+ Add subject"
                title="Add a subject"
                description="Name, icon and colour; chapters come next."
                className={buttonClass}
              >
                <SubjectForm syllabusId={s.id} onDone={reload} />
              </ModalButton>
            </div>
          </div>

          {subjects.length > 0 && (
            <ul className="grid gap-3 sm:grid-cols-2 2xl:grid-cols-3">
              {subjects.map((x) => (
                <li
                  key={x.id}
                  className="group relative flex flex-col rounded-card bg-card p-4 shadow-card ring-1 ring-line transition hover:-translate-y-0.5 hover:ring-primary"
                >
                  <div className="flex items-start gap-3">
                    <span
                      aria-hidden
                      className="grid size-11 shrink-0 place-items-center rounded-xl text-xl"
                      style={tile(x.color)}
                    >
                      {x.icon || "📘"}
                    </span>
                    <div className="min-w-0 flex-1">
                      <Link
                        href={`${here}/subjects/${x.url_slug ?? x.id}`}
                        className="font-semibold text-ink after:absolute after:inset-0 after:rounded-card group-hover:underline"
                      >
                        {x.name}
                      </Link>
                      <p className="text-xs text-ink-3">
                        {x.chapters_count}{" "}
                        {x.chapters_count === 1 ? "chapter" : "chapters"}
                      </p>
                    </div>
                  </div>
                  {x.description && (
                    <p className="mt-3 line-clamp-2 text-sm text-ink-2">
                      {x.description}
                    </p>
                  )}
                  <div className="mt-auto flex justify-end pt-3">
                    <ConfirmButton
                      action={async () => {
                        await deleteSyllabusSubject(s.id, x.id);
                        reload();
                      }}
                      message={`Remove ${x.name} and all its chapters and lessons?`}
                      className="relative z-10 rounded-md px-2 py-1 text-xs text-ink-3 hover:bg-danger-light hover:text-danger"
                    >
                      Remove
                    </ConfirmButton>
                  </div>
                </li>
              ))}
            </ul>
          )}

          {subjects.length === 0 && (
            <p className="rounded-card border border-dashed border-line bg-card p-4 text-sm text-ink-3">
              This syllabus has no subjects yet. Start with the first one.
            </p>
          )}
        </section>

        {/* Remounted after a save (new updated_at), so it closes back to read-only. */}
        <SettingsPanel
          key={`${s.id}-${s.updated_at ?? ""}`}
          id={s.id}
          onSaved={reload}
          boards={boards}
          existing={syllabi}
          initial={{
            board: s.board,
            grade: s.grade,
            academic_year: s.academic_year ?? "",
            term: s.term ?? "",
            name: s.name,
            description: s.description ?? "",
            sort_order: String(s.sort_order),
            is_active: s.is_active ? "1" : "0",
          }}
        />
      </div>
    </div>
  );
}
