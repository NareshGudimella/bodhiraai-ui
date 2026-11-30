"use client";

import { SearchField } from "@/components/list-tools";
import Form from "next/form";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { toParams } from "@/components/list-tools";
import {
  Empty,
  PageHeader,
  buttonClass,
  secondaryButtonClass,
} from "@/components/ui";
import { BOARD_TYPES, GRID_GRADES, boardLabel } from "@/lib/boards";
import type { Board } from "@/lib/super-api";
import { useBoardsAndSyllabi } from "./use-curriculum";
import {
  BoardCard,
  StartBoardCard,
  librarySubjects,
  type Row,
} from "./board-card";

// 2026-11-30: loaded in the browser (not in legacy)

/** not in legacy: the syllabi by board, then class, then optional academic year and term. */
export function CurriculumClient() {
  const params = toParams(Object.fromEntries(useSearchParams()), ["q", "type"]);
  const qRaw = params.get("q") ?? "";
  const q = qRaw.trim().toLowerCase();
  const type = params.get("type") ?? "";
  const { boards, syllabi, gate } = useBoardsAndSyllabi();
  if (!boards || !syllabi) return gate;
  const rowsOf = (b: Board) =>
    syllabi.filter((s) => s.board.toLowerCase() === b.code.toLowerCase());
  const matches = (b: Board, rows: Row[]) =>
    !q ||
    [b.name, b.code, b.state, boardLabel(b.code)].some((x) =>
      x?.toLowerCase().includes(q),
    ) ||
    rows.some((s) =>
      [s.name, s.academic_year, s.term, `class ${s.grade}`].some((x) =>
        x?.toLowerCase().includes(q),
      ),
    );
  const all = boards.map((b) => ({ b, rows: rowsOf(b) }));
  const searched = all.filter(({ b, rows }) => matches(b, rows));
  const shown = searched.filter(({ b }) => !type || b.type === type);
  const started = shown.filter(({ rows }) => rows.length);
  const notStarted = shown.filter(({ rows }) => !rows.length);

  const covered = all.reduce(
    (n, { rows }) => n + new Set(rows.map((s) => s.grade)).size,
    0,
  );
  const stats: [string, string | number, string][] = [
    [
      "Boards in use",
      `${all.filter(({ rows }) => rows.length).length} / ${boards.length}`,
      `${boards.filter((b) => b.is_active).length} active`,
    ],
    [
      "Syllabuses",
      syllabi.length,
      `${syllabi.filter((s) => s.is_active).length} active · ${syllabi.filter((s) => s.academic_year || s.term).length} by year or term`,
    ],
    ["Classes covered", covered, "board and class pairs with a syllabus"],
    [
      "Library subjects",
      syllabi.reduce((n, s) => n + librarySubjects(s), 0),
      `${syllabi.filter((s) => !librarySubjects(s)).length} syllabuses still empty`,
    ],
    [
      "Institution links",
      syllabi.reduce((n, s) => n + s.schools_count, 0),
      "institutions offering a syllabus",
    ],
  ];
  const tabHref = (t: string) => {
    const p = new URLSearchParams();
    if (qRaw) p.set("q", qRaw);
    if (t) p.set("type", t);
    return `/app/curriculum${p.size ? `?${p}` : ""}`;
  };
  const tabs: [string, string, number][] = [
    ["", "All", searched.length],
    ...BOARD_TYPES.map(([t, l]): [string, string, number] => [
      t,
      l,
      searched.filter(({ b }) => b.type === t).length,
    ]),
  ];

  return (
    <>
      <PageHeader
        title="Curriculum"
        subtitle={`Boards, classes 1–${GRID_GRADES.length} and their syllabuses, by academic year and term.`}
        action={
          <>
            <Link
              href="/app/curriculum/boards/new"
              className={secondaryButtonClass}
            >
              Add board
            </Link>
            <Link href="/app/curriculum/new" className={buttonClass}>
              New syllabus
            </Link>
          </>
        }
      />

      <dl className="mb-6 grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-5">
        {stats.map(([label, value, hint]) => (
          <div
            key={label}
            className="rounded-card bg-card p-4 shadow-card ring-1 ring-line"
          >
            <dt className="text-xs font-medium text-ink-2">{label}</dt>
            <dd className="mt-1 text-2xl font-semibold tabular-nums tracking-tight text-ink">
              {value}
            </dd>
            <dd className="mt-0.5 text-[11px] text-ink-3">{hint}</dd>
          </div>
        ))}
      </dl>

      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <nav
          aria-label="Board type"
          className="flex flex-wrap gap-1 rounded-xl bg-card p-1 shadow-card ring-1 ring-line"
        >
          {tabs.map(([t, label, n]) => (
            <Link
              key={t || "all"}
              href={tabHref(t)}
              aria-current={type === t ? "page" : undefined}
              className={`rounded-lg px-3 py-1.5 text-sm font-medium transition ${type === t ? "bg-brand text-on-brand" : "text-ink-2 hover:bg-primary-light hover:text-ink"}`}
            >
              {label} <span className="tabular-nums opacity-70">{n}</span>
            </Link>
          ))}
        </nav>
        <Form
          action="/app/curriculum"
          role="search"
          className="flex w-full items-center gap-2 sm:w-80"
        >
          {type && <input type="hidden" name="type" value={type} />}
          <SearchField
            value={qRaw}
            placeholder="Search board, state, class, year or term"
            label="Search the curriculum"
            clearHref={
              type ? `/app/curriculum?type=${type}` : "/app/curriculum"
            }
          />
        </Form>
      </div>

      {shown.length ? (
        <div className="space-y-8">
          {started.length > 0 && (
            <section aria-labelledby="in-use" className="space-y-4">
              <h2 id="in-use" className="text-sm font-semibold text-ink">
                Boards with syllabuses{" "}
                <span className="font-normal text-ink-3">
                  · {started.length}
                </span>
              </h2>
              {started.map(({ b, rows }) => (
                <BoardCard key={b.id} board={b} rows={rows} />
              ))}
            </section>
          )}
          {notStarted.length > 0 && (
            <section aria-labelledby="not-started">
              <h2
                id="not-started"
                className="mb-1 text-sm font-semibold text-ink"
              >
                Not started yet{" "}
                <span className="font-normal text-ink-3">
                  · {notStarted.length}
                </span>
              </h2>
              <p className="mb-3 text-xs text-ink-3">
                Boards with no syllabus. Add one to start its class grid.
              </p>
              <ul className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4">
                {notStarted.map(({ b }) => (
                  <StartBoardCard key={b.id} board={b} />
                ))}
              </ul>
            </section>
          )}
        </div>
      ) : (
        <Empty>No boards or syllabuses match “{qRaw}”.</Empty>
      )}
    </>
  );
}
