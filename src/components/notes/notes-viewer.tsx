"use client";

import { useState } from "react";
import { LoadFailed, PageSkeleton, usePaywallOn402 } from "@/components/browser-page";
import { inputClass } from "@/components/form";
import { EmptyState, Panel, heroSecondary } from "@/components/kit";
import { L } from "@/lib/input-limits";
import type { Note } from "@/lib/notes";
import { useBrowserData } from "@/lib/use-browser-data";
import { NoteRow } from "./note-row";

/**
 * not in legacy (2026-12-05): a student's (or a child's) published notes, grouped by subject with a
 * search box. `filter` narrows to a subject or chapter (the "Notes" panel of those pages, `compact`).
 * shortcut: the signed links last 30 minutes; reload the page for fresh ones.
 */
export function NotesViewer({
  path,
  filter,
  compact = false,
  hideWhenEmpty = false,
}: {
  path: string;
  filter?: { subject_id?: number; chapter_id?: number };
  compact?: boolean;
  hideWhenEmpty?: boolean;
}) {
  const [typed, setTyped] = useState("");
  const [search, setSearch] = useState("");
  const { data, error, loading, reload } = useBrowserData<Note[]>(path, { ...filter, search });
  usePaywallOn402(error);
  if (loading) return compact ? null : <PageSkeleton label="Loading notes" />;
  if (error || !data) return compact ? null : <LoadFailed error={error} what="notes" icon="📒" reload={() => void reload()} />;
  if (compact && hideWhenEmpty && !data.length && !search) return null;

  const groups = new Map<string, Note[]>();
  for (const n of data) groups.set(n.subject ?? "General", [...(groups.get(n.subject ?? "General") ?? []), n]);

  return (
    <Panel
      flush
      title="Notes"
      subtitle={data.length ? `${data.length} ${data.length === 1 ? "note" : "notes"}, newest first` : undefined}
      action={
        <form
          role="search"
          onSubmit={(e) => {
            e.preventDefault();
            setSearch(typed.trim());
          }}
          className="flex items-center gap-2"
        >
          <input
            type="search"
            aria-label="Search notes"
            value={typed}
            maxLength={L.search}
            onChange={(e) => setTyped(e.target.value)}
            placeholder="Search notes"
            className={`${inputClass} w-44`}
          />
          <button type="submit" className={heroSecondary}>
            Search
          </button>
        </form>
      }
    >
      {data.length ? (
        [...groups].map(([subject, notes]) => (
          <section key={subject} aria-label={subject}>
            {!compact && <h2 className="border-b border-line bg-primary-light/40 px-5 py-2 text-xs font-semibold uppercase tracking-wide text-ink-3">{subject}</h2>}
            <ul className="divide-y divide-line">
              {notes.map((n) => (
                <NoteRow key={n.id} note={n} />
              ))}
            </ul>
          </section>
        ))
      ) : (
        <EmptyState icon="📒" title={search ? "No notes match" : "No notes yet"} hint={search ? "Try another search." : "Notes your teachers share with the class appear here."} />
      )}
    </Panel>
  );
}
