"use client";

import Link from "next/link";
import { notFound, useParams } from "next/navigation";
import { ConfirmButton } from "@/components/confirm-button";
import { PageHeader, Pill, buttonClass } from "@/components/ui";
import { deleteSyllabus } from "@/lib/super-actions";
import {
  boardPath,
  newSyllabusHref,
  syllabusPath,
  variantLabel,
} from "@/lib/boards";
import { librarySubjects } from "../../board-card";
import { useCurriculum } from "../../use-curriculum";

// 2026-11-30: loaded in the browser (not in legacy)

/** not in legacy: every syllabus of one board and class (one per academic year / term). */
export function CurriculumClassClient() {
  const { board: boardParam = "", grade: gradeParam = "" } = useParams<{
    board: string;
    grade: string;
  }>();
  const c = useCurriculum(boardParam, gradeParam);
  if (!c.ready) return c.gate;
  const { board, grade, rows } = c;
  if (!board || !grade) notFound();
  const sorted = rows.toSorted(
    (a, b) =>
      (b.academic_year ?? "").localeCompare(a.academic_year ?? "") ||
      (a.term ?? "").localeCompare(b.term ?? ""),
  );
  return (
    <>
      <PageHeader
        back={{ href: boardPath(board.code), label: board.name }}
        title={`Class ${grade}`}
        subtitle={`${board.name} · ${rows.length} ${rows.length === 1 ? "syllabus" : "syllabuses"}`}
        action={
          board.is_active && (
            <Link
              href={newSyllabusHref(board.code, grade)}
              className={buttonClass}
            >
              {rows.length ? "Add year or term" : "New syllabus"}
            </Link>
          )
        }
      />
      {sorted.length ? (
        <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {sorted.map((s) => (
            <li key={s.id} className="flex flex-col gap-2">
              <Link
                href={syllabusPath(s)}
                className="group flex h-full flex-col rounded-card bg-card p-5 shadow-card ring-1 ring-line transition hover:-translate-y-0.5 hover:ring-primary"
              >
                <span className="flex items-start justify-between gap-3">
                  <span className="text-xs font-semibold uppercase tracking-wide text-ink-3">
                    {variantLabel(s)}
                  </span>
                  <Pill tone={s.is_active ? "success" : "neutral"}>
                    {s.is_active ? "Active" : "Inactive"}
                  </Pill>
                </span>
                <span className="mt-2 text-lg font-semibold text-ink group-hover:underline">
                  {s.name}
                </span>
                {s.description && (
                  <span className="mt-1 line-clamp-2 text-sm text-ink-2">
                    {s.description}
                  </span>
                )}
                <span className="mt-auto flex gap-4 pt-4 text-xs text-ink-3">
                  <span>
                    <b className="font-semibold text-ink tabular-nums">
                      {librarySubjects(s)}
                    </b>{" "}
                    subjects
                  </span>
                  <span>
                    <b className="font-semibold text-ink tabular-nums">
                      {s.schools_count}
                    </b>{" "}
                    institutions
                  </span>
                </span>
              </Link>
              {/* not in legacy (2026-12-22, owner): delete from the list too, not only inside the syllabus. */}
              <ConfirmButton
                action={deleteSyllabus.bind(null, s.id)}
                message={`Delete ${s.name}? ${librarySubjects(s) ? `Its ${librarySubjects(s)} subjects lose their syllabus. ` : ""}${s.schools_count ? `${s.schools_count} institutions stop offering it.` : ""}`}
                className="self-end rounded-lg px-3 py-1.5 text-sm font-medium text-danger hover:bg-danger-light"
              >
                Delete syllabus
              </ConfirmButton>
            </li>
          ))}
        </ul>
      ) : (
        <div className="rounded-card border border-dashed border-line bg-card px-6 py-12 text-center">
          <p className="text-sm text-ink-2">
            No syllabus for Class {grade} of {board.name} yet.
          </p>
          {board.is_active && (
            <Link
              href={newSyllabusHref(board.code, grade)}
              className={`${buttonClass} mt-4 inline-flex`}
            >
              Create one
            </Link>
          )}
        </div>
      )}
    </>
  );
}
