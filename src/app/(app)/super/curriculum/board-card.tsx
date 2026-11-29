import Link from "next/link";
import { Pill } from "@/components/ui";
import { BOARD_TYPES, GRID_GRADES, boardPath, classPath, newSyllabusHref, syllabusPath } from "@/lib/boards";
import type { Board, superApi } from "@/lib/super-api";

export type Row = Awaited<ReturnType<typeof superApi.syllabi>>[number];

/** Library subjects (the API's newer count; older APIs only send the total, which includes institution copies). */
export const librarySubjects = (s: Row) => s.library_subjects_count ?? s.subjects_count;
const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

/** Board avatar: the code's first letters on a tone per board type. */
export function BoardBadge({ board, size = "md" }: { board: Board; size?: "sm" | "md" }) {
  const tone = { national: "bg-brand text-on-brand", state: "bg-primary text-brand", international: "bg-ink text-card", other: "bg-line text-ink-2" }[board.type];
  const short = board.code.replace(/^STATE_/, "").slice(0, 4);
  return (
    <span aria-hidden className={`grid shrink-0 place-items-center rounded-xl font-bold tracking-tight ${tone} ${size === "sm" ? "size-9 text-[11px]" : "size-12 text-xs"}`}>
      {short}
    </span>
  );
}

/** One syllabus inside a class cell: its name, year and term, library subjects, institutions and status. */
export function SyllabusLink({ s }: { s: Row }) {
  const lib = librarySubjects(s);
  const copies = s.subjects_count - lib;
  return (
    <Link
      href={syllabusPath(s)}
      title={s.name}
      className={`group/s block rounded-lg bg-card p-2.5 shadow-xs ring-1 ring-line transition hover:-translate-y-px hover:ring-primary ${s.is_active ? "" : "opacity-70"}`}
    >
      <span className="flex items-start gap-1.5">
        <span aria-hidden className={`mt-1.5 size-1.5 shrink-0 rounded-full ${s.is_active ? "bg-success" : "bg-ink-3"}`} />
        <span className="line-clamp-2 text-[13px] font-semibold leading-snug text-ink group-hover/s:underline">{s.name}</span>
      </span>
      {(s.academic_year || s.term) && (
        <span className="mt-1.5 flex flex-wrap gap-1">
          {s.academic_year && <span className="rounded-full bg-primary-light px-1.5 py-px text-[10px] font-medium text-ink-2 ring-1 ring-inset ring-line">{s.academic_year}</span>}
          {s.term && <span className="rounded-full bg-brand/10 px-1.5 py-px text-[10px] font-medium text-brand ring-1 ring-inset ring-brand/20">{s.term}</span>}
        </span>
      )}
      <span className="mt-1.5 block text-[11px] leading-relaxed text-ink-3">
        <span className={lib ? "text-ink-2" : "text-warning"}>{plural(lib, "subject")}</span>
        {s.schools_count > 0 && <> · {plural(s.schools_count, "institution")}</>}
        {copies > 0 && <span className="block">+{copies} by institutions</span>}
        {!s.is_active && <span className="block">Inactive</span>}
      </span>
    </Link>
  );
}

/** A board with its classes 1-10 (plus any class above 10 that has a syllabus). */
export function BoardCard({ board, rows }: { board: Board; rows: Row[] }) {
  const byGrade = Map.groupBy(rows, (s) => s.grade);
  const filled = GRID_GRADES.filter((g) => byGrade.has(g)).length;
  const extra = [...byGrade.keys()].filter((g) => !GRID_GRADES.includes(g)).sort((a, b) => Number(a) - Number(b));
  const subjects = rows.reduce((n, s) => n + librarySubjects(s), 0);
  const typeLabel = BOARD_TYPES.find(([t]) => t === board.type)?.[1];
  const pct = Math.round((filled / GRID_GRADES.length) * 100);
  return (
    <article aria-labelledby={`board-${board.id}`} className="overflow-hidden rounded-card bg-card shadow-card ring-1 ring-line">
      <header className="flex flex-wrap items-center gap-x-4 gap-y-3 border-b border-line p-4">
        <BoardBadge board={board} />
        <div className="min-w-0 flex-1 basis-56">
          <h3 id={`board-${board.id}`} className="font-semibold text-ink">
            <Link href={boardPath(board.code)} className="hover:underline">{board.name}</Link>
          </h3>
          <p className="text-xs text-ink-3">
            {board.code} · {typeLabel}{board.state ? ` · ${board.state}` : ""}
            {!board.is_active && <> · <Pill>Inactive</Pill></>}
          </p>
        </div>
        <div className="w-40">
          <p className="flex justify-between text-xs text-ink-2">
            <span>Classes</span>
            <span className="font-semibold tabular-nums text-ink">{filled}/{GRID_GRADES.length}</span>
          </p>
          <div role="progressbar" aria-label={`${board.name} class coverage`} aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} className="mt-1 h-1.5 overflow-hidden rounded-full bg-primary-light">
            <div className="h-full rounded-full bg-success" style={{ width: `${pct}%` }} />
          </div>
          <p className="mt-1 text-[11px] text-ink-3">{plural(rows.length, "syllabus", "syllabuses")} · {plural(subjects, "subject")}</p>
        </div>
        <nav aria-label={`${board.name} actions`} className="flex items-center gap-1 text-xs font-medium">
          <Link href={`/app/curriculum/boards/${board.id}`} className="rounded-md px-2 py-1.5 text-ink-2 hover:bg-primary-light hover:text-ink">Edit</Link>
          {board.is_active && (
            <Link href={newSyllabusHref(board.code)} className="rounded-md bg-primary-light px-2.5 py-1.5 text-ink ring-1 ring-inset ring-line hover:bg-primary/30">+ Syllabus</Link>
          )}
        </nav>
      </header>
      <ul className="grid grid-cols-2 gap-px bg-line sm:grid-cols-3 lg:grid-cols-5 [&>*]:min-w-0">
        {[...GRID_GRADES, ...extra].map((g) => {
          const list = byGrade.get(g);
          return (
            <li key={g} className={`flex flex-col gap-2 p-3 ${list ? "bg-page/60" : "bg-card"}`}>
              <Link href={classPath(board.code, g)} className="flex items-center justify-between text-xs font-semibold text-ink-2 hover:text-ink">
                <span>Class {g}</span>
                {list && list.length > 1 && <span className="rounded-full bg-line px-1.5 text-[10px] tabular-nums">{list.length}</span>}
              </Link>
              {list?.map((s) => <SyllabusLink key={s.id} s={s} />)}
              {board.is_active && (
                <Link
                  href={newSyllabusHref(board.code, g)}
                  aria-label={`Add ${list ? "another" : "a"} syllabus for Class ${g} of ${board.name}`}
                  className={list
                    ? "rounded-md px-1 text-[11px] text-ink-3 hover:text-ink hover:underline"
                    : "flex min-h-11 items-center justify-center rounded-lg border border-dashed border-line text-xs font-medium text-ink-3 transition hover:border-primary hover:bg-primary-light hover:text-ink"}
                >
                  {list ? "+ Year or term" : "+ Add"}
                </Link>
              )}
              {!list && !board.is_active && <span className="flex min-h-11 items-center justify-center text-xs text-ink-3">–</span>}
            </li>
          );
        })}
      </ul>
    </article>
  );
}

/** A board without syllabi yet: a compact card to start one. */
export function StartBoardCard({ board }: { board: Board }) {
  return (
    <li className="flex items-center gap-3 rounded-card bg-card p-3 shadow-card ring-1 ring-line">
      <BoardBadge board={board} size="sm" />
      <span className="min-w-0 flex-1">
        <Link href={boardPath(board.code)} className="block truncate text-sm font-medium text-ink hover:underline">{board.name}</Link>
        <span className="block truncate text-xs text-ink-3">{board.code}{board.state ? ` · ${board.state}` : ""}{board.is_active ? "" : " · Inactive"}</span>
      </span>
      {board.is_active ? (
        <Link href={newSyllabusHref(board.code)} aria-label={`Add a syllabus to ${board.name}`} className="shrink-0 rounded-md px-2 py-1 text-xs font-medium text-brand hover:bg-primary-light">+ Add</Link>
      ) : (
        <Link href={`/app/curriculum/boards/${board.id}`} className="shrink-0 rounded-md px-2 py-1 text-xs text-ink-3 hover:bg-primary-light">Edit</Link>
      )}
    </li>
  );
}
