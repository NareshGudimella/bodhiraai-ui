/** not in legacy (2026-12-22): grades classes can be made in (GET /admin/class-grades). */
export type ClassGrade = {
  grade: string;
  /** The syllabus it comes from; empty when the institution has none (1–10 then). */
  syllabus: string;
  /** Syllabus subjects a new section of this grade gets. */
  subjects: number;
  from_syllabus: boolean;
};
export type ClassGrades = {
  grades: ClassGrade[];
  branches: { id: number; name: string; grades: string[] | null }[];
};

export const DEFAULT_GRADES = Array.from({ length: 10 }, (_, i) =>
  String(i + 1),
);

/** Grades 1, 2 … 10 by number, then anything else (LKG, UKG) by name. */
export const gradeOrder = (x: string, y: string) =>
  (Number(x) || 99) - (Number(y) || 99) || x.localeCompare(y);

/** "6–10", "1–5, 8" or "LKG, 1–3": runs of whole numbers are shortened. */
export function gradeSpan(list: string[]): string {
  const sorted = [...list].sort(gradeOrder);
  const out: string[] = [];
  for (let i = 0; i < sorted.length; i++) {
    const n = Number(sorted[i]);
    let j = i;
    while (
      Number.isInteger(n) &&
      j + 1 < sorted.length &&
      Number(sorted[j + 1]) === n + (j + 1 - i)
    )
      j++;
    out.push(
      j > i + 1
        ? `${sorted[i]}–${sorted[j]}`
        : sorted.slice(i, j + 1).join(", "),
    );
    i = j;
  }
  return out.join(", ");
}

/** The grades a branch teaches, from the institution's list (null = all of them). */
export const branchGradeList = (
  all: string[],
  branch?: { grades: string[] | null } | null,
) =>
  branch?.grades?.length
    ? all.filter((g) =>
        branch.grades!.some((b) => b.toLowerCase() === g.toLowerCase()),
      )
    : all;
