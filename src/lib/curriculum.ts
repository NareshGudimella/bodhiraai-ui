import "server-only";
import { notFound } from "next/navigation";
import { superApi } from "@/lib/super-api";
import { boardSeg, gradeSeg, variantSeg } from "@/lib/boards";

/** Board, class and syllabus rows for a /super/curriculum/<board>/<class>/<variant> URL. not in legacy */
export async function curriculumAt(boardParam: string, gradeParam?: string) {
  const [boards, syllabi] = await Promise.all([superApi.boards(), superApi.syllabi()]);
  const board = boards.find((b) => boardSeg(b.code) === boardParam.toLowerCase());
  if (!board) return { boards, syllabi, board: undefined, grade: undefined, rows: [] };
  const all = syllabi.filter((s) => s.board.toLowerCase() === board.code.toLowerCase());
  const grade = gradeParam?.toLowerCase().match(/^class-([1-9]|1[0-2])$/)?.[1]; // the API allows classes 1-12
  if (gradeParam !== undefined && !grade) notFound();
  return { boards, syllabi, board, grade, rows: grade ? all.filter((s) => gradeSeg(s.grade) === `class-${grade}`) : all };
}

/** An old link's syllabus (slug or id, from /super/syllabi/<x> or /super/curriculum/<x>). */
export const findLegacySyllabus = (syllabi: Awaited<ReturnType<typeof superApi.syllabi>>, ref: string) =>
  syllabi.find((s) => s.slug?.toLowerCase() === ref.toLowerCase() || String(s.id) === ref);

export const matchVariant = <T extends { academic_year?: string | null; term?: string | null }>(rows: T[], param: string) =>
  rows.find((s) => variantSeg(s) === param.toLowerCase());
