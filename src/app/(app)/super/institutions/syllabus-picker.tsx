"use client";

import { useState } from "react";
import { boardLabel } from "@/lib/boards";

type Option = { id: number; board: string; grade: string; name: string; academic_year?: string | null; term?: string | null };

/**
 * not in legacy layout: the institution's syllabuses as tappable cards grouped by board, with a search,
 * per-board "Select all" and a running count. Posts the same `syllabi[]` checkboxes as before.
 * The selection is owned by the caller (it survives the form's reset after a failed save).
 */
export function SyllabusPicker({ options, picked, onChange, error }: {
  options: Option[]; picked: Set<number>; onChange: (next: Set<number>) => void; error?: string;
}) {
  const [q, setQ] = useState("");
  const needle = q.trim().toLowerCase();
  const label = (s: Option) => `Class ${s.grade}`;
  const extra = (s: Option) => [s.academic_year, s.term].filter(Boolean).join(" · ");
  const matches = (s: Option) =>
    !needle || [boardLabel(s.board), s.board, s.name, label(s), extra(s)].some((x) => x.toLowerCase().includes(needle));
  const boards = [...Map.groupBy(options.filter(matches), (s) => s.board)].map(([board, list]) => [
    board,
    list.toSorted((a, b) => Number(a.grade) - Number(b.grade) || extra(a).localeCompare(extra(b))),
  ] as const);
  const set = (ids: number[], on: boolean) => {
    const next = new Set(picked);
    for (const id of ids) {
      if (on) next.add(id);
      else next.delete(id);
    }
    onChange(next);
  };
  const boardsPicked = new Set(options.filter((s) => picked.has(s.id)).map((s) => s.board)).size;

  return (
    <fieldset className="space-y-3">
      <legend className="sr-only">Syllabuses</legend>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-sm font-semibold text-ink">Syllabuses</p>
          <p className="text-xs text-ink-3">What its teachers and students can study. Pick one or more classes per board.</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span className={`rounded-full px-2.5 py-1 text-xs font-medium ring-1 ring-inset ${picked.size ? "bg-brand text-on-brand ring-brand" : "bg-card text-ink-3 ring-line"}`}>
            {picked.size ? `${picked.size} selected · ${boardsPicked} ${boardsPicked === 1 ? "board" : "boards"}` : "None selected"}
          </span>
          {picked.size > 0 && (
            <button type="button" onClick={() => onChange(new Set())} className="rounded-md px-2 py-1 text-xs font-medium text-ink-2 hover:bg-primary-light hover:text-ink">
              Clear all
            </button>
          )}
          <span className="relative">
            <svg aria-hidden viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" className="pointer-events-none absolute left-2.5 top-1/2 size-4 -translate-y-1/2 text-ink-3">
              <path d="M9 15A6 6 0 1 0 9 3a6 6 0 0 0 0 12Zm4.5-1.5L17 17" />
            </svg>
            <input
              type="search"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              onKeyDown={(e) => { if (e.key === "Enter") e.preventDefault(); }} // don't submit the form
              placeholder="Find board or class…"
              aria-label="Find a syllabus"
              className="w-52 rounded-lg border border-line bg-card py-1.5 pl-8 pr-2 text-sm text-ink outline-none placeholder:text-ink-3 focus:border-primary-dark focus:ring-2 focus:ring-primary/40"
            />
          </span>
        </div>
      </div>

      {boards.length ? (
        <div className="grid gap-3 [&>*]:min-w-0 @2xl:grid-cols-2 @5xl:grid-cols-3">
          {boards.map(([board, list]) => {
            const ids = list.map((s) => s.id);
            const on = ids.filter((id) => picked.has(id)).length;
            const all = on === ids.length;
            return (
              <section key={board} aria-label={boardLabel(board)} className={`rounded-xl p-3 ring-1 transition ${on ? "bg-card ring-primary/60" : "bg-card ring-line"}`}>
                <header className="mb-2.5 flex items-center justify-between gap-2">
                  <span className="min-w-0">
                    <span className="block truncate text-sm font-semibold text-ink">{boardLabel(board)}</span>
                    <span className="block text-[11px] text-ink-3">{on ? `${on} of ${ids.length} selected` : `${ids.length} ${ids.length === 1 ? "class" : "classes"}`}</span>
                  </span>
                  <button type="button" onClick={() => set(ids, !all)} className="shrink-0 rounded-md px-2 py-1 text-xs font-medium text-brand hover:bg-primary-light">
                    {all ? "Clear" : "Select all"}
                  </button>
                </header>
                <div className="flex flex-wrap gap-2">
                  {list.map((s) => {
                    const checked = picked.has(s.id);
                    return (
                      <label key={s.id} title={s.name} className={`group flex cursor-pointer items-center gap-2 rounded-lg px-2.5 py-1.5 text-sm ring-1 ring-inset transition has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-primary-dark ${checked ? "bg-brand text-on-brand ring-brand" : "bg-page/60 text-ink-2 ring-line hover:bg-primary-light hover:text-ink"}`}>
                        <input type="checkbox" name="syllabi[]" value={s.id} checked={checked} onChange={(e) => set([s.id], e.target.checked)} className="sr-only" />
                        <span aria-hidden className={`grid size-4 place-items-center rounded border text-[10px] ${checked ? "border-primary-light bg-primary-light text-brand" : "border-line bg-card"}`}>{checked ? "✓" : ""}</span>
                        <span className="font-medium">{label(s)}</span>
                        {extra(s) && <span className={`text-[11px] ${checked ? "text-on-brand/80" : "text-ink-3"}`}>{extra(s)}</span>}
                      </label>
                    );
                  })}
                </div>
              </section>
            );
          })}
        </div>
      ) : (
        <p className="rounded-xl bg-card px-4 py-6 text-center text-sm text-ink-3 ring-1 ring-line">No syllabus matches “{q.trim()}”.</p>
      )}
      {/* Picked but hidden by the search: still posted. */}
      {[...picked].filter((id) => !boards.some(([, list]) => list.some((s) => s.id === id))).map((id) => (
        <input key={id} type="hidden" name="syllabi[]" value={id} />
      ))}
      {error && <p className="text-xs text-danger">{error}</p>}
    </fieldset>
  );
}
