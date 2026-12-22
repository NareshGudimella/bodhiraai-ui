"use client";

import { ProgressRing } from "@/components/charts/ProgressRing";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { EmptyState, PageHero, Segmented } from "@/components/kit";
import type { Subject } from "@/lib/student-api";
import { plural } from "../parts";
import { usePageData } from "@/components/browser-page";
import { SubjectGrid } from "./subject-grid";

/** not in legacy: a progress filter in the URL (?progress=), computed from the subjects already loaded. */
const FILTERS = [
  ["", "All"],
  ["active", "In progress"],
  ["new", "Not started"],
  ["done", "Completed"],
] as const;
const stage = (s: Subject) => {
  const c = s.completion;
  if (!c || !c.lessons_completed) return "new";
  return c.lessons_completed >= c.lessons_total ? "done" : "active";
};

const GENERAL = "general";
const yearOf = (s: Subject) => s.syllabus?.academic_year ?? GENERAL;
const gradeOrder = (a: string, b: string) =>
  (Number(a) || 99) - (Number(b) || 99) || a.localeCompare(b);

/** 2026-11-30: loaded in the browser (not in legacy). */
export function SubjectsClient() {
  const sp = useSearchParams();
  const { data: everything, gate } = usePageData<Subject[]>(
    "/student/subjects",
    { grades: "all" },
    "subjects",
  );
  if (gate || !everything) return gate;
  // not in legacy (2026-11-29): by grade and academic year. Your grade opens; others are shown locked.
  const grades = [...new Set(everything.map((s) => s.grade ?? "All"))].sort(
    gradeOrder,
  );
  // The student's own grade only when some subject is theirs (the API's `own_grade`). Before
  // (2026-12-22 fix) a student with none of their own grade got the first grade shown as theirs:
  // its subjects looked open, and opening one answered 403, shown as a 404.
  const ownGrade =
    everything.find((s) => s.own_grade && s.grade)?.grade ??
    (everything.some((s) => s.own_grade) ? "All" : "");
  const grade = grades.includes(sp.get("grade") ?? "")
    ? sp.get("grade")!
    : ownGrade || grades[0] || "";
  const years = [...new Set(everything.map(yearOf))].sort().reverse();
  const year = years.includes(sp.get("year") ?? "") ? sp.get("year")! : "";
  const inScope = (s: Subject) =>
    (s.grade ?? "All") === grade && (!year || yearOf(s) === year);
  const subjects = everything.filter(inScope);
  const locked = subjects.length > 0 && subjects.every((s) => !s.own_grade);
  const href = (next: Record<string, string>) => {
    const p = new URLSearchParams({
      ...(grade !== ownGrade && { grade }),
      ...(year && { year }),
      ...next,
    });
    for (const [k, v] of [...p]) if (!v) p.delete(k);
    return `/app/subjects${p.size ? `?${p}` : ""}`;
  };
  const filter = FILTERS.some(([k]) => k && k === sp.get("progress"))
    ? sp.get("progress")!
    : "";
  const shown = subjects.filter((s) => !filter || stage(s) === filter);
  const lessons = subjects.reduce(
    (n, s) => n + (s.completion?.lessons_total ?? 0),
    0,
  );
  const done = subjects.reduce(
    (n, s) => n + (s.completion?.lessons_completed ?? 0),
    0,
  );
  const chapters = subjects.reduce((n, s) => n + (s.chapters_count ?? 0), 0);

  return (
    <div className="space-y-6">
      <PageHero
        eyebrow="Learn"
        title="Subjects"
        subtitle={
          locked
            ? `Grade ${grade} subjects, for a look ahead or back. Only your grade's subjects open.`
            : "Pick a subject to see its chapters."
        }
        chips={[
          {
            label:
              grade === "All"
                ? "All grades"
                : `Grade ${grade}${grade === ownGrade ? " · your grade" : ""}`,
            tone: grade === ownGrade ? "brand" : "neutral",
          },
          ...(year
            ? [
                {
                  label:
                    year === GENERAL
                      ? "Not year-specific"
                      : `Academic year ${year}`,
                  tone: "outline" as const,
                },
              ]
            : []),
        ]}
        stats={[
          { label: "Subjects", value: subjects.length },
          { label: "Chapters", value: chapters },
          {
            label: "Lessons done",
            value: `${done}/${lessons}`,
            hint: lessons ? `${lessons - done} to go` : undefined,
          },
        ]}
        aside={
          <ProgressRing
            value={lessons ? Math.round((done / lessons) * 100) : null}
            label="Overall progress"
            size={76}
          />
        }
      />

      {(grades.length > 1 || years.length > 1) && (
        <div className="space-y-3 rounded-2xl bg-card p-3 shadow-card ring-1 ring-line">
          <nav
            aria-label="Grade"
            className="flex flex-wrap items-center gap-1.5"
          >
            <span className="mr-1 text-xs text-ink-3">Grade</span>
            {grades.map((g) => (
              <Link
                key={g}
                href={href({ grade: g === ownGrade ? "" : g, progress: "" })}
                aria-current={g === grade ? "true" : undefined}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1 text-xs font-medium ring-1 ring-inset transition ${g === grade ? "bg-ink text-card ring-ink" : "bg-card text-ink ring-line hover:bg-page"}`}
              >
                {g === "All" ? "All grades" : `Grade ${g}`}
                {g === ownGrade && (
                  <span className={g === grade ? "text-card/70" : "text-ink-3"}>
                    · yours
                  </span>
                )}
                {g !== ownGrade && <span aria-label="locked">🔒</span>}
                <span className={g === grade ? "text-card/70" : "text-ink-3"}>
                  {
                    everything.filter(
                      (s) =>
                        (s.grade ?? "All") === g &&
                        (!year || yearOf(s) === year),
                    ).length
                  }
                </span>
              </Link>
            ))}
          </nav>
          <nav
            aria-label="Academic year"
            className="flex flex-wrap items-center gap-1.5 border-t border-line pt-3"
          >
            <span className="mr-1 text-xs text-ink-3">Academic year</span>
            {["", ...years].map((y) => (
              <Link
                key={y || "all"}
                href={href({ year: y, progress: "" })}
                aria-current={y === year ? "true" : undefined}
                className={`rounded-lg px-3 py-1 text-xs font-medium ring-1 ring-inset transition ${y === year ? "bg-ink text-card ring-ink" : "bg-card text-ink ring-line hover:bg-page"}`}
              >
                {y === ""
                  ? "All years"
                  : y === GENERAL
                    ? "Not year-specific"
                    : y}
              </Link>
            ))}
          </nav>
        </div>
      )}

      {locked ? (
        <LockedGrid subjects={subjects} />
      ) : (
        subjects.length > 0 && (
          <div className="flex flex-wrap items-center justify-between gap-3">
            <Segmented
              label="Subject progress"
              items={FILTERS.map(([k, label]) => ({
                key: k || "all",
                href: href({ progress: k }),
                on: filter === k,
                label,
                count: k
                  ? subjects.filter((s) => stage(s) === k).length
                  : subjects.length,
              }))}
            />
            <p className="text-xs text-ink-3">
              {plural(shown.length, "subject")} shown
            </p>
          </div>
        )
      )}

      {locked ? null : !subjects.length ? (
        <div className="rounded-2xl bg-card shadow-card ring-1 ring-line">
          <EmptyState
            icon="📚"
            title="No subjects here"
            hint={
              year
                ? "Try another academic year."
                : "Your school adds subjects through its curriculum."
            }
          />
        </div>
      ) : subjects.length && !shown.length ? (
        <div className="rounded-2xl bg-card shadow-card ring-1 ring-line">
          <EmptyState
            icon="🔎"
            title={`No ${FILTERS.find(([k]) => k === filter)?.[1].toLowerCase()} subjects`}
            hint="Try another tab."
          />
        </div>
      ) : (
        <SubjectGrid subjects={shown} />
      )}
    </div>
  );
}

/** Another grade's subjects: shown, not opened (the API answers 403 outside your grade). */
function LockedGrid({ subjects }: { subjects: Subject[] }) {
  if (!subjects.length)
    return (
      <div className="rounded-2xl bg-card shadow-card ring-1 ring-line">
        <EmptyState icon="📚" title="No subjects here" />
      </div>
    );
  return (
    <div className="space-y-3">
      <p className="rounded-xl bg-page px-4 py-2.5 text-sm text-ink-2 ring-1 ring-line">
        🔒 These are another grade&apos;s subjects. Only your grade&apos;s
        subjects open; ask your school if you need access.
      </p>
      <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {subjects.map((s) => (
          <li
            key={s.id}
            className="rounded-2xl bg-card p-5 opacity-80 shadow-card ring-1 ring-line"
          >
            <div className="flex items-start gap-3">
              <span
                aria-hidden
                className="grid size-11 shrink-0 place-items-center rounded-xl bg-page text-xl ring-1 ring-line"
              >
                {s.icon ?? "📘"}
              </span>
              <div className="min-w-0 flex-1">
                <p className="truncate font-semibold text-ink">{s.name}</p>
                <p className="text-xs text-ink-3">
                  {[
                    s.syllabus?.name,
                    s.syllabus?.academic_year,
                    plural(s.chapters_count ?? 0, "chapter"),
                  ]
                    .filter(Boolean)
                    .join(" · ")}
                </p>
              </div>
              <span aria-label="locked" className="text-ink-3">
                🔒
              </span>
            </div>
            {s.description && (
              <p className="mt-3 line-clamp-2 text-[13px] text-ink-2">
                {s.description}
              </p>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}
