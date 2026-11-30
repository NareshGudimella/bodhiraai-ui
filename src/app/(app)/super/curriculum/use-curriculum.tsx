"use client";

import { useCallback, useEffect, useState, type ReactNode } from "react";
import { PageSkeleton, usePageData } from "@/components/browser-page";
import { boardSeg, gradeSeg, variantSeg } from "@/lib/boards";
import type { Board, superApi } from "@/lib/super-api";

// 2026-11-30: loaded in the browser (not in legacy). What lib/curriculum.ts (server-only) did for the curriculum pages.
export type SyllabusRow = Awaited<ReturnType<typeof superApi.syllabi>>[number];

/** An old link's syllabus (slug or id, from /super/syllabi/<x> or /super/curriculum/<x>). */
export const findLegacySyllabus = <
  T extends { slug?: string | null; id: number },
>(
  syllabi: T[],
  ref: string,
) =>
  syllabi.find(
    (s) => s.slug?.toLowerCase() === ref.toLowerCase() || String(s.id) === ref,
  );

export const matchVariant = <
  T extends { academic_year?: string | null; term?: string | null },
>(
  rows: T[],
  param: string,
) => rows.find((s) => variantSeg(s) === param.toLowerCase());

/** The boards and syllabi lists; `gate` is the skeleton or error until both are there. */
export function useBoardsAndSyllabi() {
  const a = usePageData<Board[]>("/super/boards", {}, "the curriculum");
  const b = usePageData<SyllabusRow[]>("/super/syllabi", {}, "the curriculum");
  const { reload: ra } = a;
  const { reload: rb } = b;
  const reload = useCallback(() => void Promise.all([ra(), rb()]), [ra, rb]);
  return {
    boards: a.data,
    syllabi: b.data,
    gate: (a.gate ?? b.gate) as ReactNode,
    refreshing: a.refreshing || b.refreshing,
    reload,
  };
}

/**
 * Board, class and syllabus rows for a /super/curriculum/<board>/<class>/<variant> URL. When the URL matches
 * nothing in the lists shown (cached, or from before a rename) they are loaded once more before it counts as missing.
 */
export function useCurriculum(
  boardParam: string,
  gradeParam?: string,
  variant?: string,
) {
  const { boards, syllabi, gate, refreshing, reload } = useBoardsAndSyllabi();
  const board = boards?.find(
    (b) => boardSeg(b.code) === boardParam.toLowerCase(),
  );
  const all =
    board && syllabi
      ? syllabi.filter(
          (s) => s.board.toLowerCase() === board.code.toLowerCase(),
        )
      : [];
  const grade = gradeParam?.toLowerCase().match(/^class-([1-9]|1[0-2])$/)?.[1]; // the API allows classes 1-12
  const rows = grade
    ? all.filter((s) => gradeSeg(s.grade) === `class-${grade}`)
    : all;
  const row =
    variant !== undefined
      ? (matchVariant(rows, variant) ?? findLegacySyllabus(rows, variant))
      : undefined;
  const missing =
    !!boards &&
    !!syllabi &&
    (!board ||
      (gradeParam !== undefined && !grade) ||
      (variant !== undefined && !row));
  const [retried, setRetried] = useState(false);
  const wait = missing && (refreshing || !retried);
  useEffect(() => {
    if (missing && !refreshing && !retried) {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- one-shot flag: the lists are loaded once more before a URL counts as missing
      setRetried(true);
      reload();
    } else if (!missing && retried) setRetried(false);
  }, [missing, refreshing, retried, reload]);
  if (gate || !boards || !syllabi) return { ready: false as const, gate };
  if (wait) return { ready: false as const, gate: <PageSkeleton /> };
  return {
    ready: true as const,
    boards,
    syllabi,
    board,
    grade,
    rows,
    row,
    reload,
  };
}
