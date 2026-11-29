// Kept apart from super-api.ts, which is server-only, so client forms can import it.
// not in legacy (2026-11-28): boards live in the API (`/app/curriculum/boards`); this file holds the shared labels.

export type BoardType = "national" | "state" | "international" | "other";

/** Board groups in display order. */
export const BOARD_TYPES: [BoardType, string][] = [
  ["national", "National"],
  ["state", "State"],
  ["international", "International"],
  ["other", "Other"],
];

/** Classes shown in the curriculum grid and the syllabus form (the API accepts 1-12). */
export const GRID_GRADES = Array.from({ length: 10 }, (_, i) => String(i + 1));

export const TERM_PRESETS = ["Semester 1", "Semester 2", "Term 1", "Term 2", "Term 3"];

/** Presets for the academic year: the current and the next one (the Indian year starts in June). */
export function yearPresets(now = new Date()): string[] {
  const start = now.getMonth() >= 5 ? now.getFullYear() : now.getFullYear() - 1;
  return [start, start + 1].map((y) => `${y}-${String((y + 1) % 100).padStart(2, "0")}`);
}

const STATES: Record<string, string> = {
  AP: "Andhra Pradesh", TS: "Telangana", KA: "Karnataka", TN: "Tamil Nadu", KL: "Kerala", MH: "Maharashtra", GJ: "Gujarat",
  WB: "West Bengal", UP: "Uttar Pradesh", BR: "Bihar", RJ: "Rajasthan", MP: "Madhya Pradesh", OD: "Odisha", PB: "Punjab",
};

/**
 * Readable name of a board code where the API's board list is not at hand (pickers for schools and
 * students): the built-in boards by name, any other code prettified. The curriculum page uses the real names.
 */
export function boardLabel(code: string): string {
  if (code === "CAMBRIDGE") return "Cambridge (IGCSE)";
  if (code.startsWith("STATE_")) {
    const s = code.slice(6);
    return `${STATES[s] ?? s} State Board`;
  }
  return code.includes("_") ? code.replace(/_/g, " ") : code;
}

/** Short label of a board in a default syllabus name: code for national and international, name otherwise (as the API). */
export const boardShort = (b: { code: string; name: string; type: string }) => (b.type === "state" || b.type === "other" ? b.name : b.code);

type SyllabusLike = { board: string; grade: string; academic_year?: string | null; term?: string | null };

/** "Andhra Pradesh State Board · Grade 10 · 2025-26 · Semester 1" for pickers; pass `boardName` when known. */
export function syllabusLabel(s: SyllabusLike, boardName?: string): string {
  return [boardName ?? boardLabel(s.board), `Grade ${s.grade}`, s.academic_year, s.term].filter(Boolean).join(" · ");
}

/** The name the API gives a syllabus left unnamed. */
export const suggestedName = (board: string, grade: string, year: string, term: string) =>
  [board, grade && `Class ${grade}`, year, term].filter(Boolean).join(" · ").slice(0, 120);

// Curriculum web URLs (not in legacy, 2026-11-29): /super/curriculum/<board>/<class>/<year-term>.
// The API keeps addressing syllabi by id or slug; these are web paths only.
type PathLike = { board: string; grade: string; academic_year?: string | null; term?: string | null };
const urlWord = (x: string) => x.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
/** `STATE_TS` → `state-ts` (codes are A-Z, 0-9 and `_`, so this is reversible). */
export const boardSeg = (code: string) => code.toLowerCase().replace(/_/g, "-");
export const gradeSeg = (grade: string) => `class-${grade}`;
/** `2025-26 · Semester 1` → `2025-26-semester-1`; a syllabus with no year or term is `general`. */
export const variantSeg = (s: Pick<PathLike, "academic_year" | "term">) => urlWord([s.academic_year, s.term].filter(Boolean).join(" ")) || "general";
export const boardPath = (code: string) => `/app/curriculum/${boardSeg(code)}`;
export const classPath = (code: string, grade: string) => `${boardPath(code)}/${gradeSeg(grade)}`;
export const syllabusPath = (s: PathLike) => `${classPath(s.board, s.grade)}/${variantSeg(s)}`;
export const newSyllabusHref = (board: string, grade?: string) =>
  `/app/curriculum/new?board=${encodeURIComponent(board)}${grade ? `&grade=${grade}` : ""}`;
/** "2025-26 · Semester 1", or "General" for a syllabus not tied to a year or term. */
export const variantLabel = (s: Pick<PathLike, "academic_year" | "term">) => [s.academic_year, s.term].filter(Boolean).join(" · ") || "General";
