/**
 * not in legacy (2026-11-29): academic years as "2026-27". A year starts in April
 * (Indian school calendar), counted in Asia/Kolkata, so the default moves on by itself.
 */
const FIRST = 2020;
const label = (start: number) => `${start}-${String(start + 1).slice(-2)}`;

/** The academic year `now` falls in: April 2026 to March 2027 is "2026-27". */
export function currentAcademicYear(now = new Date()): string {
  const [y, m] = new Intl.DateTimeFormat("en-CA", { year: "numeric", month: "numeric", timeZone: "Asia/Kolkata" }).format(now).split("-").map(Number);
  return label(m >= 4 ? y : y - 1);
}

/** Every year from 2020-21 to next year, newest first. */
export function academicYears(now = new Date()): string[] {
  const start = Number(currentAcademicYear(now).slice(0, 4)) + 1;
  return Array.from({ length: start - FIRST + 1 }, (_, i) => label(start - i));
}
