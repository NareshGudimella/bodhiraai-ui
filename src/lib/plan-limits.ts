/** not in legacy (2026-12-19): how many teachers, students and branches a school plan allows (null: not set). */
export type PlanLimits = {
  max_teachers?: number | null;
  max_students?: number | null;
  max_branches?: number | null;
};

export const LIMIT_ROWS = [
  ["max_teachers", "Teachers", "teacher", "teachers"],
  ["max_students", "Students", "student", "students"],
  ["max_branches", "Branches", "branch", "branches"],
] as const;

/** "Up to 50 teachers" for each limit that is set. */
export const limitLines = (p: PlanLimits): string[] =>
  LIMIT_ROWS.flatMap(([key, , one, many]) => {
    const n = p[key];
    return n ? [n === 1 ? `1 ${one}` : `Up to ${n.toLocaleString("en-IN")} ${many}`] : [];
  });
