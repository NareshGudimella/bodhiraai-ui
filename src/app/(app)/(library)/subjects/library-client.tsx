"use client";

import { SearchField } from "@/components/list-tools";
import Form from "next/form";
import Link from "next/link";
import type { CSSProperties, ReactNode } from "react";
import { useSearchParams } from "next/navigation";
import { PageSkeleton, usePageData } from "@/components/browser-page";
import { useBrowserData } from "@/lib/use-browser-data";
import {
  Empty,
  TableCard,
  buttonClass,
  secondaryButtonClass,
} from "@/components/ui";
import type { contentApi } from "@/lib/content-api";
import type { Board, superApi } from "@/lib/super-api";
import { BOARD_TYPES, boardPath } from "@/lib/boards";
import { BoardBadge } from "../../super/curriculum/board-card";

// 2026-11-30: loaded in the browser (not in legacy)
type Library = Awaited<ReturnType<typeof contentApi.library>>;
type Subject = Library["subjects"][number];

const plural = (n: number, one: string, many = `${one}s`) =>
  `${n} ${n === 1 ? one : many}`;
/** The subject's own colour as a soft tile; the brand tone when it has none. */
const tile = (color: string | null): CSSProperties => ({
  background: `color-mix(in srgb, ${color || "var(--primary)"} 16%, transparent)`,
  color: color || "var(--primary-dark)",
});
const SORTS = {
  name: "Name",
  board: "Board",
  class: "Class",
  chapters: "Chapters",
  quizzes: "Tests",
} as const;
const NO_BOARD = "none";
type SortKey = keyof typeof SORTS;
const SOURCES: [string, string][] = [
  ["", "All"],
  ["platform", "Platform"],
  ["institution", "Institutions"],
];

const Icon = ({
  d,
  className = "size-3.5",
}: {
  d: string;
  className?: string;
}) => (
  <svg
    aria-hidden
    viewBox="0 0 20 20"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.8"
    strokeLinecap="round"
    strokeLinejoin="round"
    className={`shrink-0 ${className}`}
  >
    <path d={d} />
  </svg>
);
const BOOK =
  "M4 4.5A1.5 1.5 0 0 1 5.5 3H16v12H5.5A1.5 1.5 0 0 0 4 16.5v-12ZM4 16.5A1.5 1.5 0 0 0 5.5 18H16";
const QUIZ =
  "M10 18a8 8 0 1 0 0-16 8 8 0 0 0 0 16Zm-2.2-10a2.3 2.3 0 0 1 4.4.9c0 1.5-2.2 1.9-2.2 3.1M10 14.5h.01";
const ARROW = "M7.5 5l5 5-5 5";

/** Segmented control made of links (keeps every other filter in the URL). */
function Segmented({
  label,
  items,
}: {
  label: string;
  items: { key: string; href: string; on: boolean; children: ReactNode }[];
}) {
  return (
    <nav
      aria-label={label}
      className="flex shrink-0 rounded-lg bg-page p-0.5 ring-1 ring-inset ring-line"
    >
      {items.map((i) => (
        <Link
          key={i.key}
          href={i.href}
          aria-current={i.on ? "page" : undefined}
          className={`rounded-md px-2.5 py-1 text-[13px] font-medium transition ${i.on ? "bg-card text-ink shadow-xs ring-1 ring-line" : "text-ink-2 hover:text-ink"}`}
        >
          {i.children}
        </Link>
      ))}
    </nav>
  );
}

function SubjectCard({ s, syllabus }: { s: Subject; syllabus?: string }) {
  const empty = s.chapters_count === 0;
  const accent = s.color || "var(--primary)";
  return (
    <li className="group relative flex flex-col overflow-hidden rounded-xl bg-card ring-1 ring-line transition duration-200 hover:-translate-y-0.5 hover:shadow-lg hover:ring-[color-mix(in_srgb,var(--primary)_60%,transparent)]">
      <span aria-hidden className="h-1 w-full" style={{ background: accent }} />
      <div className="flex flex-1 flex-col p-4">
        <div className="flex items-start gap-3">
          <span
            aria-hidden
            className="grid size-10 shrink-0 place-items-center rounded-lg text-lg"
            style={tile(s.color)}
          >
            {s.icon || "📘"}
          </span>
          <div className="min-w-0 flex-1">
            <Link
              href={`/app/subjects/${s.url_slug ?? s.id}`}
              className="block truncate text-[15px] font-semibold text-ink after:absolute after:inset-0"
            >
              {s.name}
            </Link>
            <p className="truncate text-xs text-ink-3">
              {syllabus ?? (s.grade ? `Class ${s.grade}` : "All classes")}
              <span aria-hidden> · </span>
              <span className={s.school_id ? "" : "font-medium text-brand"}>
                {s.school_id ? "Institution" : "Platform"}
              </span>
            </p>
          </div>
          <Icon
            d={ARROW}
            className="mt-1 size-4 text-ink-3 opacity-0 transition group-hover:translate-x-0.5 group-hover:opacity-100"
          />
        </div>
        {s.description && (
          <p className="mt-3 line-clamp-2 text-[13px] leading-relaxed text-ink-2">
            {s.description}
          </p>
        )}
        <div className="mt-auto flex items-center gap-3 pt-4 text-xs">
          <span
            className={`inline-flex items-center gap-1.5 rounded-md px-2 py-1 ${empty ? "bg-warning-light font-medium text-warning" : "bg-page text-ink-2"}`}
          >
            <Icon d={BOOK} />
            {empty ? "No chapters" : plural(s.chapters_count, "chapter")}
          </span>
          {/* An institution subject's quizzes are its teachers' (drafts included); the Quiz builder lists only your own. */}
          <span
            title={
              s.school_id
                ? "Made by this institution's teachers (drafts included). The Test builder lists only tests you created."
                : undefined
            }
            className="inline-flex items-center gap-1.5 rounded-md bg-page px-2 py-1 text-ink-2"
          >
            <Icon d={QUIZ} />
            {s.school_id && s.quizzes_count
              ? plural(s.quizzes_count, "teacher test", "teacher tests")
              : plural(s.quizzes_count, "test", "tests")}
          </span>
          {!s.is_active && (
            <span className="ml-auto rounded-md bg-line px-2 py-1 font-medium text-ink-2">
              Hidden
            </span>
          )}
        </div>
      </div>
    </li>
  );
}

function SubjectTable({
  rows,
  syllabusOf,
  boardOf,
  sortHref,
  sort,
  dir,
}: {
  rows: Subject[];
  syllabusOf: (s: Subject) => string | undefined;
  boardOf: (s: Subject) => Board | undefined;
  sortHref: (k: SortKey) => string;
  sort: SortKey;
  dir: "asc" | "desc";
}) {
  const th = (k: SortKey, cls = "") => (
    <th
      scope="col"
      className={cls}
      aria-sort={
        sort === k ? (dir === "asc" ? "ascending" : "descending") : undefined
      }
    >
      <Link
        href={sortHref(k)}
        className="inline-flex items-center gap-1 hover:text-ink"
      >
        {SORTS[k]}
        <span aria-hidden className={sort === k ? "text-ink" : "opacity-30"}>
          {sort === k && dir === "desc" ? "↓" : "↑"}
        </span>
      </Link>
    </th>
  );
  return (
    <TableCard className="ring-line">
      <table className="data-table">
        <thead>
          <tr>
            {th("name")}
            {th("board")}
            {th("class")}
            <th scope="col">Syllabus</th>
            <th scope="col">Source</th>
            {th("chapters", "num")}
            {th("quizzes", "num")}
            <th scope="col">Status</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((s) => (
            <tr key={s.id}>
              <td>
                <Link
                  href={`/app/subjects/${s.url_slug ?? s.id}`}
                  className="flex items-center gap-2.5 font-medium hover:underline"
                >
                  <span
                    aria-hidden
                    className="grid size-7 shrink-0 place-items-center rounded-lg text-sm"
                    style={tile(s.color)}
                  >
                    {s.icon || "📘"}
                  </span>
                  {s.name}
                </Link>
              </td>
              <td className="whitespace-nowrap" title={boardOf(s)?.name}>
                {boardOf(s)?.code ?? <span className="text-ink-3">—</span>}
              </td>
              <td className="whitespace-nowrap">
                {s.grade ? `Class ${s.grade}` : "Any"}
              </td>
              <td className="max-w-64 truncate">
                {syllabusOf(s) ?? <span className="text-ink-3">—</span>}
              </td>
              <td>{s.school_id ? "Institution" : "Platform"}</td>
              <td className={`num ${s.chapters_count ? "" : "text-warning"}`}>
                {s.chapters_count}
              </td>
              <td
                className="num"
                title={
                  s.school_id && s.quizzes_count
                    ? "Made by this institution's teachers"
                    : undefined
                }
              >
                {s.quizzes_count}
                {s.school_id && s.quizzes_count > 0 && (
                  <span className="ml-1 text-[11px] text-ink-3">teachers</span>
                )}
              </td>
              <td>
                <span className="inline-flex items-center gap-1.5 text-xs">
                  <span
                    aria-hidden
                    className={`size-1.5 rounded-full ${s.is_active ? "bg-success" : "bg-ink-3"}`}
                  />
                  {s.is_active ? "Visible" : "Hidden"}
                </span>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </TableCard>
  );
}

/** not in legacy layout: the content library, browsed by board and class (navigator), with source, search, cards or table. */
export function LibraryClient() {
  const params = useSearchParams();
  const boardParam = (params.get("board") ?? "").toLowerCase();
  const view = params.get("view") === "table" ? "table" : "cards";
  const sort: SortKey =
    (params.get("sort") ?? "") in SORTS
      ? (params.get("sort") as SortKey)
      : "name";
  const dir = params.get("dir") === "desc" ? "desc" : "asc";
  const qRaw = params.get("q") ?? "";
  const q = qRaw.trim().toLowerCase();
  const source = params.get("source") ?? "";
  const grade = params.get("grade") ?? "";
  const lib = usePageData<Library>("/content", {}, "subjects");
  // The syllabus and board names are extras: without them the page still shows the subjects.
  const syl =
    useBrowserData<Awaited<ReturnType<typeof superApi.syllabi>>>(
      "/super/syllabi",
    );
  const bds = useBrowserData<Board[]>("/super/boards");
  if (
    lib.gate ||
    !lib.data ||
    (!syl.data && !syl.error) ||
    (!bds.data && !bds.error)
  )
    return lib.gate ?? <PageSkeleton />;
  const { subjects, totals } = lib.data;
  const syllabi = syl.data ?? [];
  const boards = bds.data ?? [];
  const syllabusName = new Map(syllabi.map((s) => [s.id, s.name]));
  const syllabusBoard = new Map(
    syllabi.map((s) => [s.id, s.board.toLowerCase()]),
  );
  const boardByCode = new Map(boards.map((b) => [b.code.toLowerCase(), b]));
  const boardOf = (s: Subject) =>
    s.syllabus_id
      ? boardByCode.get(syllabusBoard.get(s.syllabus_id) ?? "")
      : undefined;
  const boardKey = (s: Subject) => boardOf(s)?.code.toLowerCase() ?? NO_BOARD;
  const typeRank = (b?: Board) =>
    b ? BOARD_TYPES.findIndex(([t]) => t === b.type) : 99;
  const boardRank = (a?: Board, b?: Board) =>
    typeRank(a) - typeRank(b) ||
    (a?.sort_order ?? 0) - (b?.sort_order ?? 0) ||
    (a?.name ?? "").localeCompare(b?.name ?? "");
  const keyRank = (a: string, b: string) =>
    a === NO_BOARD
      ? 1
      : b === NO_BOARD
        ? -1
        : boardRank(boardByCode.get(a), boardByCode.get(b));
  const classKey = (s: Subject) => s.grade ?? "all";
  const classRank = (a: string, b: string) =>
    a === "all" ? 1 : b === "all" ? -1 : Number(a) - Number(b);

  const bySource = (s: Subject) =>
    !source || (source === "platform" ? !s.school_id : !!s.school_id);
  const bySearch = (s: Subject) =>
    !q ||
    [
      s.name,
      s.description,
      s.syllabus_id ? syllabusName.get(s.syllabus_id) : null,
      boardOf(s)?.name,
      boardOf(s)?.code,
    ].some((x) => x?.toLowerCase().includes(q));
  // `pool`: source + search; the navigator counts from it, the board and class pick narrow it further.
  const pool = subjects.filter((s) => bySource(s) && bySearch(s));
  const shown = pool.filter(
    (s) =>
      (!boardParam || boardKey(s) === boardParam) &&
      (!grade || classKey(s) === grade),
  );
  const cmp: Record<SortKey, (a: Subject, b: Subject) => number> = {
    name: (a, b) => a.name.localeCompare(b.name),
    board: (a, b) =>
      keyRank(boardKey(a), boardKey(b)) ||
      classRank(classKey(a), classKey(b)) ||
      a.name.localeCompare(b.name),
    class: (a, b) =>
      classRank(classKey(a), classKey(b)) || a.name.localeCompare(b.name),
    chapters: (a, b) =>
      a.chapters_count - b.chapters_count || a.name.localeCompare(b.name),
    quizzes: (a, b) =>
      a.quizzes_count - b.quizzes_count || a.name.localeCompare(b.name),
  };
  const sorted = shown.toSorted(
    (a, b) => (dir === "desc" ? -1 : 1) * cmp[sort](a, b),
  );
  const boardGroups = [...Map.groupBy(sorted, boardKey)].sort(([a], [b]) =>
    keyRank(a, b),
  );
  const classGroups = (list: Subject[]) =>
    [...Map.groupBy(list, classKey)].sort(([a], [b]) => classRank(a, b));
  // Navigator tree: every board in the pool with its classes.
  const tree = [...Map.groupBy(pool, boardKey)]
    .sort(([a], [b]) => keyRank(a, b))
    .map(([k, list]) => ({ k, list, classes: classGroups(list) }));

  const platform = subjects.filter((s) => !s.school_id).length;
  const noChapters = subjects.filter((s) => s.chapters_count === 0).length;
  const stats: [string, number, string][] = [
    [
      "Subjects",
      totals.subjects,
      `${platform} platform · ${totals.subjects - platform} institution`,
    ],
    [
      "Chapters",
      totals.chapters,
      noChapters
        ? `${plural(noChapters, "subject")} without chapters`
        : "every subject has chapters",
    ],
    [
      "Lessons",
      totals.lessons,
      totals.chapters
        ? `≈ ${Math.round(totals.lessons / totals.chapters)} per chapter`
        : "add chapters first",
    ],
    [
      "Tests",
      totals.quizzes,
      `${subjects.filter((s) => !s.school_id).reduce((n, s) => n + s.quizzes_count, 0)} platform · ${subjects.filter((s) => s.school_id).reduce((n, s) => n + s.quizzes_count, 0)} by institution teachers`,
    ],
  ];
  const href = (next: Record<string, string>) => {
    const p = new URLSearchParams({
      ...(qRaw && { q: qRaw }),
      ...(source && { source }),
      ...(boardParam && { board: boardParam }),
      ...(grade && { grade }),
      ...(view === "table" && { view }),
      ...(sort !== "name" && { sort }),
      ...(dir === "desc" && { dir }),
      ...next,
    });
    for (const [k, v] of [...p]) if (!v) p.delete(k);
    return `/app/subjects${p.size ? `?${p}` : ""}`;
  };
  const boardTitle = (k: string) => boardByCode.get(k)?.name ?? "No board";
  const classTitle = (g: string) => (g === "all" ? "Any class" : `Class ${g}`);
  const active: [string, string][] = [
    ...(boardParam
      ? [
          [boardTitle(boardParam), href({ board: "", grade: "" })] as [
            string,
            string,
          ],
        ]
      : []),
    ...(grade
      ? [[classTitle(grade), href({ grade: "" })] as [string, string]]
      : []),
    ...(qRaw ? [[`“${qRaw}”`, href({ q: "" })] as [string, string]] : []),
  ];
  const navLink = (on: boolean) =>
    `flex items-center justify-between gap-2 rounded-lg px-2.5 py-1.5 text-sm transition ${on ? "bg-brand text-on-brand" : "text-ink-2 hover:bg-primary-light hover:text-ink"}`;
  const chip = (on: boolean) =>
    `shrink-0 rounded-full px-3 py-1 text-xs font-medium ring-1 ring-inset transition ${on ? "bg-brand text-on-brand ring-brand" : "bg-card text-ink-2 ring-line hover:bg-primary-light"}`;

  return (
    <div className="space-y-6">
      {/* Header: title, actions and the library totals in one panel */}
      <header className="overflow-hidden rounded-2xl bg-card shadow-card ring-1 ring-line">
        <div className="flex flex-wrap items-end justify-between gap-4 bg-gradient-to-br from-primary-light/80 via-card to-card px-6 pb-5 pt-6">
          <div className="min-w-0">
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-brand/80">
              Course content
            </p>
            <h1 className="mt-1 text-2xl font-semibold tracking-tight text-ink sm:text-[28px]">
              Subjects
            </h1>
            <p className="mt-1 text-sm text-ink-2">
              Every subject by board and class, with its chapters, lessons and
              tests.
            </p>
          </div>
          <div className="flex gap-2">
            <Link href="/app/curriculum" className={secondaryButtonClass}>
              Curriculum
            </Link>
            <Link href="/app/tests" className={buttonClass}>
              Tests
            </Link>
          </div>
        </div>
        <dl className="grid grid-cols-2 divide-line border-t border-line lg:grid-cols-4 lg:divide-x [&>*:nth-child(n+3)]:border-t [&>*:nth-child(n+3)]:border-line lg:[&>*:nth-child(n+3)]:border-t-0 [&>*:nth-child(2n)]:border-l [&>*:nth-child(2n)]:border-line lg:[&>*:nth-child(2n)]:border-l-0">
          {stats.map(([label, value, hint]) => (
            <div key={label} className="px-6 py-4">
              <dt className="text-xs font-medium text-ink-3">{label}</dt>
              <dd className="mt-0.5 text-2xl font-semibold tabular-nums tracking-tight text-ink">
                {value.toLocaleString("en-IN")}
              </dd>
              <dd className="text-[11px] text-ink-3">{hint}</dd>
            </div>
          ))}
        </dl>
      </header>

      <div className="grid gap-6 [&>*]:min-w-0 lg:grid-cols-[250px_minmax(0,1fr)]">
        {/* Library navigator (boards → classes); chips on small screens */}
        <aside
          aria-label="Browse by board and class"
          className="hidden lg:block"
        >
          <nav className="sticky top-20 max-h-[calc(100vh-6rem)] space-y-4 overflow-y-auto rounded-2xl bg-card p-3 shadow-card ring-1 ring-line">
            <Link
              href={href({ board: "", grade: "" })}
              aria-current={!boardParam && !grade ? "page" : undefined}
              className={navLink(!boardParam && !grade)}
            >
              <span className="font-medium">All subjects</span>
              <span className="text-xs tabular-nums opacity-70">
                {pool.length}
              </span>
            </Link>
            {tree.map(({ k, list, classes }) => {
              const b = boardByCode.get(k);
              const open = boardParam === k;
              return (
                <div key={k}>
                  <Link
                    href={href({ board: k, grade: "" })}
                    aria-current={open && !grade ? "page" : undefined}
                    className={`${navLink(open && !grade)} py-2`}
                  >
                    <span className="flex min-w-0 items-center gap-2">
                      {b ? (
                        <BoardBadge board={b} size="sm" />
                      ) : (
                        <span
                          aria-hidden
                          className="grid size-9 shrink-0 place-items-center rounded-xl bg-line text-xs font-bold"
                        >
                          —
                        </span>
                      )}
                      <span className="min-w-0">
                        <span className="block truncate text-[13px] font-semibold">
                          {b?.code.replace(/^STATE_/, "") ?? "No board"}
                        </span>
                        <span
                          className={`block truncate text-[11px] ${open && !grade ? "opacity-80" : "text-ink-3"}`}
                        >
                          {b?.name ?? "Not linked to a syllabus"}
                        </span>
                      </span>
                    </span>
                    <span className="text-xs tabular-nums opacity-70">
                      {list.length}
                    </span>
                  </Link>
                  <ul className="mt-1 space-y-0.5 border-l border-line pl-3 ml-[26px]">
                    {classes.map(([g, rows]) => {
                      const on = open && grade === g;
                      return (
                        <li key={g}>
                          <Link
                            href={href({ board: k, grade: g })}
                            aria-current={on ? "page" : undefined}
                            className={`${navLink(on)} py-1 text-[13px]`}
                          >
                            <span>{classTitle(g)}</span>
                            <span className="text-xs tabular-nums opacity-70">
                              {rows.length}
                            </span>
                          </Link>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              );
            })}
          </nav>
        </aside>

        <div className="space-y-5">
          {/* Toolbar */}
          <div className="z-20 space-y-3 lg:sticky lg:top-14 rounded-2xl bg-card/90 p-3 shadow-card ring-1 ring-line backdrop-blur supports-[backdrop-filter]:bg-card/75">
            <div className="flex flex-wrap items-center gap-2">
              <Form
                action="/app/subjects"
                role="search"
                className="flex min-w-52 flex-1"
              >
                {view === "table" && (
                  <input type="hidden" name="view" value="table" />
                )}
                {source && <input type="hidden" name="source" value={source} />}
                {boardParam && (
                  <input type="hidden" name="board" value={boardParam} />
                )}
                {grade && <input type="hidden" name="grade" value={grade} />}
                <SearchField
                  value={qRaw}
                  placeholder="Search subjects, syllabuses or boards…"
                  label="Search subjects"
                  clearHref={href({ q: "" })}
                />
              </Form>
              <Segmented
                label="Source"
                items={SOURCES.map(([v, label]) => ({
                  key: v || "all",
                  href: href({ source: v }),
                  on: source === v,
                  children: (
                    <>
                      {label}{" "}
                      <span className="tabular-nums opacity-60">
                        {
                          subjects.filter(
                            (s) =>
                              bySearch(s) &&
                              (!v ||
                                (v === "platform"
                                  ? !s.school_id
                                  : !!s.school_id)),
                          ).length
                        }
                      </span>
                    </>
                  ),
                }))}
              />
              <Segmented
                label="View"
                items={(["cards", "table"] as const).map((v) => ({
                  key: v,
                  href: href({ view: v === "table" ? "table" : "" }),
                  on: view === v,
                  children: <span className="capitalize">{v}</span>,
                }))}
              />
            </div>
            {/* Board and class chips for small screens (the navigator is hidden there) */}
            <div className="flex gap-1.5 overflow-x-auto pb-0.5 lg:hidden">
              <Link
                href={href({ board: "", grade: "" })}
                className={chip(!boardParam)}
              >
                All boards
              </Link>
              {tree.map(({ k, list }) => (
                <Link
                  key={k}
                  href={href({ board: k, grade: "" })}
                  className={chip(boardParam === k)}
                >
                  {boardByCode.get(k)?.code.replace(/^STATE_/, "") ??
                    "No board"}{" "}
                  <span className="opacity-60">{list.length}</span>
                </Link>
              ))}
            </div>
            {boardParam && (
              <div className="flex gap-1.5 overflow-x-auto pb-0.5 lg:hidden">
                {tree
                  .find((t) => t.k === boardParam)
                  ?.classes.map(([g, rows]) => (
                    <Link
                      key={g}
                      href={href({ grade: grade === g ? "" : g })}
                      className={chip(grade === g)}
                    >
                      {classTitle(g)}{" "}
                      <span className="opacity-60">{rows.length}</span>
                    </Link>
                  ))}
              </div>
            )}
            <div className="flex flex-wrap items-center gap-2 text-xs text-ink-3">
              <span>
                <b className="font-semibold text-ink tabular-nums">
                  {sorted.length}
                </b>{" "}
                of {subjects.length} subjects
              </span>
              {active.map(([label, clear]) => (
                <Link
                  key={label}
                  href={clear}
                  className="inline-flex items-center gap-1 rounded-full bg-primary-light px-2 py-0.5 font-medium text-ink-2 ring-1 ring-inset ring-line hover:bg-primary/30"
                  aria-label={`Remove filter ${label}`}
                >
                  {label} <span aria-hidden>×</span>
                </Link>
              ))}
              {active.length > 1 && (
                <Link
                  href={href({ q: "", board: "", grade: "" })}
                  className="font-medium text-brand hover:underline"
                >
                  Clear all
                </Link>
              )}
              {view === "table" && (
                <span className="ml-auto">
                  Sorted by {SORTS[sort].toLowerCase()},{" "}
                  {dir === "asc" ? "ascending" : "descending"}
                </span>
              )}
            </div>
          </div>

          {sorted.length && view === "table" ? (
            <SubjectTable
              rows={sorted}
              syllabusOf={(s) =>
                s.syllabus_id ? syllabusName.get(s.syllabus_id) : undefined
              }
              boardOf={boardOf}
              sortHref={(k) =>
                href({
                  sort: k === "name" ? "" : k,
                  dir: sort === k && dir === "asc" ? "desc" : "",
                })
              }
              sort={sort}
              dir={dir}
            />
          ) : boardGroups.length ? (
            <div className="space-y-10">
              {boardGroups.map(([k, list]) => {
                const b = boardByCode.get(k);
                const chapters = list.reduce((n, x) => n + x.chapters_count, 0);
                const quizzes = list.reduce((n, x) => n + x.quizzes_count, 0);
                return (
                  <section key={k} aria-labelledby={`board-${k}`}>
                    <header className="mb-4 flex flex-wrap items-center gap-3">
                      {b ? (
                        <BoardBadge board={b} />
                      ) : (
                        <span
                          aria-hidden
                          className="grid size-12 place-items-center rounded-xl bg-line text-sm font-bold text-ink-2"
                        >
                          —
                        </span>
                      )}
                      <div className="min-w-0 flex-1">
                        <h2
                          id={`board-${k}`}
                          className="truncate text-lg font-semibold tracking-tight text-ink"
                        >
                          {boardTitle(k)}
                        </h2>
                        <p className="text-xs text-ink-3">
                          {b
                            ? `${b.code}${b.state ? ` · ${b.state}` : ""}`
                            : "Subjects not linked to a syllabus"}{" "}
                          · {plural(list.length, "subject")} ·{" "}
                          {plural(chapters, "chapter")} ·{" "}
                          {plural(quizzes, "test", "tests")}
                        </p>
                      </div>
                      {b && (
                        <Link
                          href={boardPath(b.code)}
                          className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-brand hover:bg-primary-light"
                        >
                          Curriculum <Icon d={ARROW} />
                        </Link>
                      )}
                    </header>
                    <div className="space-y-6">
                      {classGroups(list).map(([g, rows]) => (
                        <div key={g}>
                          <div className="mb-3 flex items-center gap-3">
                            <h3 className="text-xs font-semibold uppercase tracking-[0.12em] text-ink-2">
                              {classTitle(g)}
                            </h3>
                            <span className="h-px flex-1 bg-line" />
                            <span className="text-xs tabular-nums text-ink-3">
                              {plural(rows.length, "subject")}
                            </span>
                          </div>
                          <ul className="grid gap-4 sm:grid-cols-2 2xl:grid-cols-3 [&>*]:min-w-0">
                            {rows.map((s) => (
                              <SubjectCard
                                key={s.id}
                                s={s}
                                syllabus={
                                  s.syllabus_id
                                    ? syllabusName.get(s.syllabus_id)
                                    : undefined
                                }
                              />
                            ))}
                          </ul>
                        </div>
                      ))}
                    </div>
                  </section>
                );
              })}
            </div>
          ) : subjects.length ? (
            <Empty>
              No subjects match these filters.{" "}
              <Link
                href="/app/subjects"
                className="font-medium text-brand underline"
              >
                Show all
              </Link>
            </Empty>
          ) : (
            <Empty>
              No subjects yet. Add them to a syllabus under{" "}
              <Link
                href="/app/curriculum"
                className="font-medium text-brand underline"
              >
                Curriculum
              </Link>
              .
            </Empty>
          )}
        </div>
      </div>
    </div>
  );
}
