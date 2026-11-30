"use client";

import Link from "next/link";
import { notFound, useParams, useRouter } from "next/navigation";
import { useEffect } from "react";
import {
  PageHeader,
  Pill,
  buttonClass,
  secondaryButtonClass,
} from "@/components/ui";
import {
  BOARD_TYPES,
  GRID_GRADES,
  newSyllabusHref,
  syllabusPath,
} from "@/lib/boards";
import { BoardCard, librarySubjects } from "../board-card";
import { findLegacySyllabus, useCurriculum } from "../use-curriculum";

// 2026-11-30: loaded in the browser (not in legacy)

/** not in legacy: one board's classes and syllabi. An old syllabus link (/super/curriculum/<slug or id>) moves to its new URL. */
export function CurriculumBoardClient() {
  const { board: param = "" } = useParams<{ board: string }>();
  const router = useRouter();
  const c = useCurriculum(param);
  const old =
    c.ready && !c.board ? findLegacySyllabus(c.syllabi, param) : undefined;
  useEffect(() => {
    if (old) router.replace(syllabusPath(old));
  }, [old, router]);
  if (!c.ready) return c.gate;
  const { board, rows } = c;
  if (!board) return old ? null : notFound();
  const classes = new Set(rows.map((s) => s.grade)).size;
  const subjects = rows.reduce((n, s) => n + librarySubjects(s), 0);
  const typeLabel = BOARD_TYPES.find(([t]) => t === board.type)?.[1];
  return (
    <>
      <title>{`${board.name} · Bodhira`}</title>
      <PageHeader
        back={{ href: "/app/curriculum", label: "Curriculum" }}
        title={board.name}
        subtitle={
          <>
            {board.code}
            {typeLabel ? ` · ${typeLabel} board` : ""}
            {board.state ? ` · ${board.state}` : ""}{" "}
            {!board.is_active && <Pill>Inactive</Pill>}
          </>
        }
        action={
          <>
            <Link
              href={`/app/curriculum/boards/${board.id}`}
              className={secondaryButtonClass}
            >
              Edit board
            </Link>
            {board.is_active && (
              <Link href={newSyllabusHref(board.code)} className={buttonClass}>
                New syllabus
              </Link>
            )}
          </>
        }
      />
      <dl className="mb-6 grid grid-cols-3 gap-3">
        {[
          ["Classes covered", `${classes} of ${GRID_GRADES.length}`],
          ["Syllabuses", rows.length],
          ["Subjects", subjects],
        ].map(([label, value]) => (
          <div
            key={label}
            className="rounded-card bg-card p-4 shadow-card ring-1 ring-line"
          >
            <dt className="text-xs font-medium text-ink-2">{label}</dt>
            <dd className="mt-1 text-2xl font-semibold tabular-nums tracking-tight text-ink">
              {value}
            </dd>
          </div>
        ))}
      </dl>
      <BoardCard board={board} rows={rows} />
    </>
  );
}
