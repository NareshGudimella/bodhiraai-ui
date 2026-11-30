"use client";

import Link from "next/link";
import { notFound, useParams, useSearchParams } from "next/navigation";
import { usePageData } from "@/components/browser-page";
import type { adminApi } from "@/lib/admin-api";
import {
  EmptyState,
  PageHero,
  Segmented,
  Trail,
  heroSecondary,
} from "@/components/kit";
import { boardLabel, boardSeg } from "@/lib/boards";
import { plural } from "../admin-kit";
import { SyllabusToggle } from "./syllabus-toggle";

const SHOW = [
  ["", "All"],
  ["subscribed", "Subscribed"],
  ["available", "Not subscribed"],
] as const;
type Syllabi = Awaited<ReturnType<typeof adminApi.syllabi>>;
type Syllabus = Syllabi["syllabi"][number];
const gradeOrder = (a: string, b: string) =>
  (Number(a) || 99) - (Number(b) || 99) || a.localeCompare(b);
const lessonsOf = (list: Syllabus[]) =>
  list.reduce(
    (n, s) => n + (s.subjects ?? []).reduce((m, x) => m + x.lessons, 0),
    0,
  );

/**
 * 2026-11-30: loaded in the browser (not in legacy).
 * not in legacy (2026-11-29): the curriculum by board. With no board: a card per board
 * and every board's syllabuses in its own section. With a board (/app/curriculum/cbse):
 * that board only, grouped by grade.
 */
export function CurriculumView() {
  const { board: boardParam = null } = useParams<{ board?: string }>();
  const sp = useSearchParams();
  const show =
    sp.get("show") === "subscribed" || sp.get("show") === "available"
      ? (sp.get("show") as string)
      : "";
  // Admin only: proxy.ts keeps other roles out (ROLE_AREAS '/admin/curriculum').
  const d = usePageData<Syllabi>("/admin/syllabi", {}, "the curriculum");
  if (d.gate || !d.data) return d.gate;
  const { school, syllabi, opted_ids } = d.data;
  const opted = new Set(opted_ids);
  const boards = [...new Set(syllabi.map((s) => s.board))].sort((a, b) =>
    boardLabel(a).localeCompare(boardLabel(b)),
  );
  const board = boardParam
    ? (boards.find((b) => boardSeg(b) === boardParam) ?? null)
    : null;
  if (boardParam && !board) notFound();
  const is = (s: Syllabus) =>
    !show || (show === "subscribed") === opted.has(s.id);
  const scope = board ? syllabi.filter((s) => s.board === board) : syllabi;
  const inUse = scope.filter((s) => opted.has(s.id));
  const base = board ? `/app/curriculum/${boardSeg(board)}` : "/app/curriculum";

  const grid = (list: Syllabus[]) => (
    <ul className="grid gap-4 [&>*]:min-w-0 sm:grid-cols-2 xl:grid-cols-3">
      {list.map((s) => (
        <li key={s.id}>
          <SyllabusToggle
            syllabus={s}
            subscribed={opted.has(s.id)}
            onChanged={() => void d.reload()}
          />
        </li>
      ))}
    </ul>
  );
  const groups: [string, string, Syllabus[], string | null][] = board
    ? [...new Set(scope.map((s) => s.grade))]
        .sort(gradeOrder)
        .map((g) => [
          g,
          `Grade ${g}`,
          scope.filter((s) => s.grade === g && is(s)),
          null,
        ])
    : boards.map((b) => [
        b,
        boardLabel(b),
        syllabi.filter((s) => s.board === b && is(s)),
        `/app/curriculum/${boardSeg(b)}`,
      ]);
  const visible = groups.filter(([, , list]) => list.length);

  return (
    <div className="space-y-6">
      {board && (
        <Trail
          items={[
            { href: "/app/curriculum", label: "Curriculum" },
            { label: boardLabel(board) },
          ]}
        />
      )}
      <PageHero
        eyebrow={board ? "Board" : "Academics"}
        title={board ? boardLabel(board) : "Curriculum"}
        subtitle={
          board
            ? `Every ${boardLabel(board)} syllabus, grade by grade. Subscribe to bring its subjects to ${school.name}.`
            : `Boards and grades ${school.name} subscribes to. Their subjects appear for your students.`
        }
        actions={
          <Link href="/app/subjects" className={heroSecondary}>
            Your subjects →
          </Link>
        }
        stats={[
          {
            label: "Syllabuses",
            value: scope.length,
            hint: board
              ? plural(new Set(scope.map((s) => s.grade)).size, "grade")
              : `from ${plural(boards.length, "board")}`,
          },
          {
            label: "Subscribed",
            value: inUse.length,
            hint: inUse.length
              ? "in use by your school"
              : "subscribe to one to start",
          },
          {
            label: "Not subscribed",
            value: scope.length - inUse.length,
            hint: "available to add",
          },
          {
            label: "Subjects in use",
            value: inUse.reduce((n, s) => n + s.subjects_count, 0),
            hint: lessonsOf(inUse)
              ? `${lessonsOf(inUse)} lessons for your students`
              : "from subscribed syllabuses",
          },
        ]}
      />

      {!board && boards.length > 0 && (
        <ul
          className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4"
          aria-label="Boards"
        >
          {boards.map((b) => {
            const list = syllabi.filter((s) => s.board === b);
            const on = list.filter((s) => opted.has(s.id)).length;
            return (
              <li key={b}>
                <Link
                  href={`/app/curriculum/${boardSeg(b)}`}
                  className={`group flex h-full items-center gap-3 rounded-2xl bg-card p-4 shadow-card ring-1 transition hover:ring-primary/50 ${on ? "ring-success/40" : "ring-line"}`}
                >
                  <span
                    aria-hidden
                    className="grid size-11 shrink-0 place-items-center rounded-xl bg-brand text-[11px] font-bold uppercase text-on-brand"
                  >
                    {b.replace(/^STATE_/i, "").slice(0, 5)}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block font-semibold leading-snug text-ink">
                      {boardLabel(b)}
                    </span>
                    <span className="block text-xs text-ink-3">
                      {plural(list.length, "syllabus", "syllabuses")} ·{" "}
                      {on ? (
                        <span className="font-medium text-success">
                          {on} subscribed
                        </span>
                      ) : (
                        "none subscribed"
                      )}
                    </span>
                  </span>
                  <span
                    aria-hidden
                    className="text-ink-3 transition group-hover:translate-x-0.5 group-hover:text-ink"
                  >
                    →
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      )}

      {board && boards.length > 1 && (
        <nav
          aria-label="Other boards"
          className="flex flex-wrap items-center gap-1.5 text-xs"
        >
          <span className="text-ink-3">Boards</span>
          {boards.map((b) => (
            <Link
              key={b}
              href={`/app/curriculum/${boardSeg(b)}`}
              aria-current={b === board ? "page" : undefined}
              className={`rounded-full px-2.5 py-1 font-medium ring-1 ring-inset ${b === board ? "bg-ink text-card ring-ink" : "text-ink-2 ring-line hover:text-ink"}`}
            >
              {boardLabel(b)}
            </Link>
          ))}
        </nav>
      )}

      {scope.length > 0 && (
        <Segmented
          label="Subscription"
          items={SHOW.map(([v, label]) => ({
            key: v || "all",
            href: v ? `${base}?show=${v}` : base,
            on: show === v,
            label,
            count: scope.filter(
              (s) => !v || (v === "subscribed") === opted.has(s.id),
            ).length,
          }))}
        />
      )}

      {visible.length ? (
        <div className="space-y-8">
          {visible.map(([key, title, list, more]) => (
            <section key={key} aria-label={title} className="space-y-3">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h2 className="text-base font-semibold text-ink">
                  {title}
                  <span className="ml-2 text-xs font-normal text-ink-3">
                    {plural(list.length, "syllabus", "syllabuses")} ·{" "}
                    {list.filter((s) => opted.has(s.id)).length} subscribed
                  </span>
                </h2>
                {more && (
                  <Link
                    href={more}
                    className="text-sm font-medium text-primary-dark hover:underline"
                  >
                    Open board →
                  </Link>
                )}
              </div>
              {grid(list)}
            </section>
          ))}
        </div>
      ) : (
        <div className="rounded-2xl bg-card shadow-card ring-1 ring-line">
          {scope.length ? (
            <EmptyState
              icon="🔎"
              title={
                show === "subscribed"
                  ? "No subscriptions here yet"
                  : "Everything here is subscribed"
              }
              action={
                <Link href={base} className={heroSecondary}>
                  Show all
                </Link>
              }
            />
          ) : (
            <EmptyState
              icon="🗂️"
              title="No syllabuses are available yet"
              hint="The Bodhira team publishes them; check back soon."
            />
          )}
        </div>
      )}
    </div>
  );
}
