/**
 * Quiz web URLs (not in legacy, 2026-11-29): /quizzes/<subject url_slug>/<quiz slug without "quiz-">.
 * The API keeps addressing quizzes by id or slug; these are web paths only. Client-safe.
 */
export const NO_SUBJECT = "no-subject";
/** "quiz-chapter-1-number-systems" → "chapter-1-number-systems" (kept when that would leave nothing or only digits). */
export const shortQuizSlug = (slug?: string | null, id?: number) => {
  const s = slug ?? String(id ?? "");
  const short = s.replace(/^quiz-/, "");
  return short && !/^\d+$/.test(short) ? short : s;
};
export const quizPath = (q: { slug?: string | null; id: number }, subject?: { url_slug?: string | null; id: number } | null) =>
  `/app/tests/${subject ? (subject.url_slug ?? String(subject.id)) : NO_SUBJECT}/${shortQuizSlug(q.slug, q.id)}`;
