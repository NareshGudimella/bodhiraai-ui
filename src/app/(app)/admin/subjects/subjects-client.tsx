"use client";

import Form from "next/form";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { CHART_COLORS } from "@/components/charts/scale";
import { SearchField } from "@/components/list-tools";
import {
  EmptyState,
  PageHero,
  Panel,
  Segmented,
  StatusPill,
  heroSecondary,
  tintTile,
} from "@/components/kit";
import {
  LoadFailed,
  PageSkeleton,
  usePaywallOn402,
} from "@/components/browser-page";
import { useShell } from "@/components/client-shell";
import type { AdminSubject } from "@/lib/admin-api";
import { useBrowserData } from "@/lib/use-browser-data";
import { Meter, plural } from "../admin-kit";
import { boardLabel, boardSeg } from "@/lib/boards";

const STATUSES = [
  ["", "All"],
  ["active", "Active"],
  ["hidden", "Hidden"],
] as const;

/**
 * 2026-11-30: loaded in the browser (not in legacy). Read-only list (GET /admin/subjects). School admins no longer create,
 * edit, hide or delete subjects: they come from the Super Admin's curricula.
 * not in legacy (legacy subjects.blade.php had the editor)
 */
export function SubjectsClient() {
  const searchParams = useSearchParams();
  const { user: me } = useShell();
  const {
    data: subjects,
    error,
    loading,
    reload,
  } = useBrowserData<AdminSubject[]>("/admin/subjects", {
    include: "curricula",
  });
  usePaywallOn402(error);
  if (loading || !me) return <PageSkeleton label="Loading subjects" />;
  if (error || !subjects)
    return (
      <LoadFailed
        error={error}
        what="subjects"
        icon="📚"
        reload={() => void reload()}
      />
    );
  const sp = {
    status: searchParams.get("status"),
    q: searchParams.get("q"),
    board: searchParams.get("board"),
    grade: searchParams.get("grade"),
  };
  const status =
    sp.status === "active" || sp.status === "hidden" ? sp.status : "";
  const q = sp.q ? sp.q.trim() : "";
  // not in legacy (2026-11-29): by board, then by class 1–10. Subjects with no syllabus are the school's own.
  const boardOf = (s: AdminSubject) => s.board ?? "OWN";
  const boards = [...new Set(subjects.map(boardOf))].sort((a, b) =>
    a === "OWN"
      ? 1
      : b === "OWN"
        ? -1
        : boardLabel(a).localeCompare(boardLabel(b)),
  );
  const board =
    sp.board && boards.some((b) => boardSeg(b) === sp.board)
      ? boards.find((b) => boardSeg(b) === sp.board)!
      : "";
  const grade = sp.grade && /^\d{1,2}$/.test(sp.grade) ? sp.grade : "";
  const nameOf = (b: string) => (b === "OWN" ? "Your own" : boardLabel(b));
  const link = (next: Record<string, string>) => {
    const p = new URLSearchParams({
      ...(board && { board: boardSeg(board) }),
      ...(grade && { grade }),
      ...(status && { status }),
      ...(q && { q }),
      ...next,
    });
    for (const [k, v] of [...p]) if (!v) p.delete(k);
    return `/app/subjects${p.size ? `?${p}` : ""}`;
  };
  const is = (s: AdminSubject, v: string) =>
    !v || (v === "active") === s.is_active;
  const matches = (s: AdminSubject) =>
    is(s, status) && (!q || s.name.toLowerCase().includes(q.toLowerCase()));
  const inBoard = (s: AdminSubject) => !board || boardOf(s) === board;
  const shown = subjects.filter(
    (s) => matches(s) && inBoard(s) && (!grade || s.grade === grade),
  );
  const GRADES = Array.from({ length: 10 }, (_, i) => String(i + 1));
  const active = subjects.filter((s) => s.is_active).length;
  const chapters = subjects.reduce((n, s) => n + s.chapters_count, 0);
  const noChapters = subjects.filter((s) => !s.chapters_count).length;
  const lessons = subjects.reduce((n, s) => n + (s.lessons_count ?? 0), 0);
  const untaught = subjects.filter((s) => s.classes_count === 0).length;
  const grades = new Set(subjects.map((s) => s.grade).filter(Boolean)).size;
  return (
    <div className="space-y-6">
      <PageHero
        eyebrow="Academics"
        title="Subjects"
        subtitle={
          <>
            Subjects available to your school. They come from the Super
            Admin&apos;s curricula
            {me.role === "admin" ? (
              <>
                ; choose the curricula your school uses under{" "}
                <Link
                  href="/app/curriculum"
                  className="font-semibold text-brand hover:underline"
                >
                  Curriculum
                </Link>
                .
              </>
            ) : (
              "."
            )}
          </>
        }
        actions={
          <Link href="/app/library" className={heroSecondary}>
            Browse content →
          </Link>
        }
        stats={[
          {
            label: "Subjects",
            value: subjects.length,
            hint: grades
              ? `across ${plural(grades, "class", "classes")}`
              : undefined,
          },
          {
            label: "Active",
            value: active,
            hint:
              subjects.length - active
                ? `${subjects.length - active} hidden`
                : "all visible",
          },
          {
            label: "Lessons",
            value: lessons,
            hint: `${chapters} chapters · ${subjects.reduce((n, s) => n + (s.videos_count ?? 0), 0)} videos`,
          },
          {
            label: "Not in a class",
            value: untaught,
            hint: untaught
              ? "link them in Classes"
              : noChapters
                ? `${noChapters} without chapters`
                : "every subject is taught",
          },
        ]}
      />

      {subjects.length > 0 && (
        <div className="space-y-3 rounded-2xl bg-card p-3 shadow-card ring-1 ring-line">
          <div className="flex flex-wrap items-center gap-2">
            <Form
              action="/app/subjects"
              role="search"
              className="min-w-56 flex-1"
            >
              {board && (
                <input type="hidden" name="board" value={boardSeg(board)} />
              )}
              {grade && <input type="hidden" name="grade" value={grade} />}
              {status && <input type="hidden" name="status" value={status} />}
              <SearchField
                value={q}
                placeholder="Find a subject"
                label="Find a subject"
                clearHref={link({ q: "" })}
              />
            </Form>
            <Segmented
              label="Status"
              items={STATUSES.map(([v, label]) => ({
                key: v || "all",
                href: link({ status: v }),
                on: status === v,
                label,
                count: subjects.filter(
                  (s) =>
                    is(s, v) && inBoard(s) && (!grade || s.grade === grade),
                ).length,
              }))}
            />
          </div>
          <div className="flex overflow-x-auto">
            <Segmented
              label="Board"
              items={[
                ["", "All boards"],
                ...boards.map((b) => [b, nameOf(b)]),
              ].map(([v, label]) => ({
                key: v || "all",
                href: link({ board: v ? boardSeg(v) : "", grade: "" }),
                on: board === v,
                label,
                count: subjects.filter(
                  (s) => matches(s) && (!v || boardOf(s) === v),
                ).length,
              }))}
            />
          </div>
          <nav
            aria-label="Class"
            className="flex flex-wrap items-center gap-1.5 border-t border-line pt-3"
          >
            <span className="mr-1 text-xs text-ink-3">Class</span>
            {["", ...GRADES].map((g) => {
              const n = subjects.filter(
                (s) => matches(s) && inBoard(s) && (!g || s.grade === g),
              ).length;
              const on = grade === g;
              return (
                <Link
                  key={g || "all"}
                  href={link({ grade: g })}
                  aria-current={on ? "true" : undefined}
                  className={`inline-flex min-w-9 items-center justify-center gap-1 rounded-lg px-2.5 py-1 text-xs font-medium ring-1 ring-inset transition ${on ? "bg-ink text-card ring-ink" : n ? "bg-card text-ink ring-line hover:bg-page" : "bg-card text-ink-3/60 ring-line/60"}`}
                >
                  {g ? g : "All"}
                  {n > 0 && (
                    <span className={on ? "text-card/70" : "text-ink-3"}>
                      {n}
                    </span>
                  )}
                </Link>
              );
            })}
          </nav>
        </div>
      )}

      {shown.length ? (
        <div className="space-y-8">
          {(board ? [board] : boards)
            .filter((b) => shown.some((s) => boardOf(s) === b))
            .map((b) => {
              const list = shown.filter((s) => boardOf(s) === b);
              const gradesHere = [
                ...new Set(list.map((s) => s.grade ?? "")),
              ].sort((x, y) => (Number(x) || 99) - (Number(y) || 99));
              return (
                <section key={b} aria-label={nameOf(b)} className="space-y-4">
                  <h2 className="flex flex-wrap items-baseline gap-2 text-base font-semibold text-ink">
                    {nameOf(b)}
                    <span className="text-xs font-normal text-ink-3">
                      {plural(list.length, "subject")}
                    </span>
                    {b !== "OWN" && !board && (
                      <Link
                        href={link({ board: boardSeg(b), grade: "" })}
                        className="ml-auto text-sm font-medium text-primary-dark hover:underline"
                      >
                        Only {nameOf(b)} →
                      </Link>
                    )}
                  </h2>
                  {gradesHere.map((g) => (
                    <div key={g || "none"} className="space-y-2">
                      <p className="text-xs font-semibold uppercase tracking-[0.12em] text-ink-3">
                        {g ? `Class ${g}` : "All classes"}
                      </p>
                      <ul className="grid gap-4 md:grid-cols-2 2xl:grid-cols-3">
                        {list
                          .filter((s) => (s.grade ?? "") === g)
                          .map((s) => (
                            <SubjectCard key={s.id} s={s} />
                          ))}
                      </ul>
                    </div>
                  ))}
                </section>
              );
            })}
        </div>
      ) : (
        <Panel>
          {subjects.length ? (
            <EmptyState
              icon="🔎"
              title={
                grade
                  ? `No subjects for Class ${grade}${board ? ` in ${nameOf(board)}` : ""}`
                  : "No subjects match"
              }
              hint={
                grade && me.role === "admin"
                  ? "Subscribe to that class's syllabus under Curriculum."
                  : undefined
              }
              action={
                <Link href="/app/subjects" className={heroSecondary}>
                  Show all
                </Link>
              }
            />
          ) : (
            <EmptyState
              icon="📚"
              title="No subjects yet"
              hint={
                me.role === "admin"
                  ? "Subscribe to a curriculum to add its subjects."
                  : "Your institution admin chooses the curricula."
              }
              action={
                me.role === "admin" && (
                  <Link href="/app/curriculum" className={heroSecondary}>
                    Choose curricula
                  </Link>
                )
              }
            />
          )}
        </Panel>
      )}
    </div>
  );
}

/** not in legacy (2026-11-29): a subject's content, where it's taught and how students score. */
function SubjectCard({ s }: { s: AdminSubject }) {
  const taught = s.classes_count ?? 0;
  return (
    <li className="flex flex-col rounded-2xl bg-card p-5 shadow-card ring-1 ring-line">
      <div className="flex items-start gap-3">
        <span
          aria-hidden
          className="grid size-12 shrink-0 place-items-center rounded-xl text-2xl ring-1 ring-line"
          style={tintTile(s.color)}
        >
          {s.icon ?? "📘"}
        </span>
        <div className="min-w-0 flex-1">
          <p className="truncate font-semibold text-ink">{s.name}</p>
          <p className="text-xs text-ink-3">
            {s.grade ? `Class ${s.grade}` : "All classes"} ·{" "}
            {s.source === "curriculum"
              ? (s.syllabus?.name ?? "Curriculum")
              : "Your institution"}
          </p>
        </div>
        <StatusPill tone={s.is_active ? "success" : "neutral"}>
          {s.is_active ? "Active" : "Hidden"}
        </StatusPill>
      </div>
      {s.description && (
        <p className="mt-3 line-clamp-2 text-[13px] text-ink-2">
          {s.description}
        </p>
      )}
      <dl className="mt-4 grid grid-cols-4 divide-x divide-line rounded-xl bg-page text-center ring-1 ring-line">
        {(
          [
            ["Chapters", s.chapters_count],
            ["Lessons", s.lessons_count],
            ["Videos", s.videos_count],
            ["Tests", s.quizzes_count],
          ] as const
        ).map(([k, v]) => (
          <div key={k} className="px-1 py-2">
            <dd className="text-base font-semibold tabular-nums text-ink">
              {v ?? "–"}
            </dd>
            <dt className="text-[11px] text-ink-3">{k}</dt>
          </div>
        ))}
      </dl>
      {s.quiz_attempts !== undefined && (
        <div className="mt-4">
          <Meter
            label={
              s.quiz_attempts
                ? `Students' test average · ${plural(s.quiz_attempts, "attempt")}`
                : "No test attempts yet"
            }
            value={s.avg_quiz_percent ?? 0}
            color={CHART_COLORS[1]}
          />
        </div>
      )}
      <div aria-hidden className="min-h-3 flex-1" />
      <p className="mt-4 border-t border-line pt-3 text-xs">
        {taught ? (
          <span className="text-ink-2">
            Taught in {plural(taught, "class", "classes")}
            {s.teachers?.length ? (
              <>
                {" "}
                by{" "}
                <span className="font-medium text-ink">
                  {s.teachers.join(", ")}
                </span>
              </>
            ) : (
              <span className="font-medium text-warning">
                {" "}
                · no teacher assigned
              </span>
            )}
          </span>
        ) : (
          <span className="font-medium text-warning">
            Not linked to any class yet:{" "}
            <Link href="/app/classes" className="underline">
              link it in Classes
            </Link>
          </span>
        )}
      </p>
    </li>
  );
}
