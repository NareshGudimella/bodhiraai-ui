"use client";

import { useState } from "react";
import { LoadFailed, PageSkeleton, usePaywallOn402 } from "@/components/browser-page";
import { inputClass } from "@/components/form";
import { EmptyState, PageHero, Panel, heroPrimary, heroSecondary } from "@/components/kit";
import { Select } from "@/components/select";
import { BrowserApiError, browserApi } from "@/lib/browser-api";
import { L } from "@/lib/input-limits";
import type { Note, NoteOptions } from "@/lib/notes";
import { useBrowserData } from "@/lib/use-browser-data";
import { NoteForm } from "./note-form";
import { NoteRow } from "./note-row";

const rowButton = "rounded-lg px-3 py-1.5 text-sm font-medium text-ink-2 ring-1 ring-line transition hover:bg-primary-light";

/**
 * not in legacy (2026-12-05): study notes for teachers (their own) and institution admins and branch
 * managers (the whole school or branch): filters, upload, edit / replace the file, delete.
 */
export function NotesManager({ scope }: { scope: "teacher" | "admin" }) {
  const [classId, setClassId] = useState("");
  const [subjectId, setSubjectId] = useState("");
  const [chapterId, setChapterId] = useState("");
  const [status, setStatus] = useState("");
  const [typed, setTyped] = useState("");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [editing, setEditing] = useState<Note | "new" | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  const opts = useBrowserData<NoteOptions>("/notes/options");
  const list = useBrowserData<Note[]>("/notes", { class_id: classId, subject_id: subjectId, chapter_id: chapterId, status, search, page });
  usePaywallOn402(list.error);
  if (list.loading || opts.loading) return <PageSkeleton label="Loading notes" />;
  if (list.error || opts.error || !list.data || !opts.data)
    return <LoadFailed error={list.error ?? opts.error} what="notes" icon="📒" reload={() => void Promise.all([list.reload(), opts.reload()])} />;

  const options = opts.data;
  const meta = list.meta as { total: number; last_page: number } | null;
  const subjects = classId
    ? (options.find((c) => String(c.id) === classId)?.subjects ?? [])
    : [...new Map(options.flatMap((c) => c.subjects).map((s) => [s.id, s])).values()];
  const chapters = subjects.find((s) => String(s.id) === subjectId)?.chapters ?? [];
  const reset = (fn: () => void) => {
    fn();
    setPage(1);
  };
  const remove = async (n: Note) => {
    if (!window.confirm(`Delete "${n.title}"? Students will no longer see it.`)) return;
    try {
      await browserApi(`/notes/${n.public_id}`, { method: "DELETE" });
      setMessage("Note deleted.");
      void list.reload();
    } catch (err) {
      setMessage(err instanceof BrowserApiError ? err.message : "Could not delete the note.");
    }
  };

  return (
    <div className="space-y-6">
      <PageHero
        icon="📒"
        eyebrow={scope === "teacher" ? "Teaching" : "Academics"}
        title="Notes"
        subtitle={
          scope === "teacher"
            ? "Study notes you share with your classes. Students are notified when you publish."
            : "Study notes for every class of your institution, from any teacher or from you."
        }
        actions={
          options.length ? (
            <button type="button" onClick={() => setEditing("new")} className={heroPrimary}>
              + Upload note
            </button>
          ) : undefined
        }
        stats={[{ label: "Notes", value: meta?.total ?? 0, hint: "matching the filters" }]}
      />

      <Panel
        flush
        title="All notes"
        subtitle="Newest first."
        action={
          <form
            role="search"
            onSubmit={(e) => {
              e.preventDefault();
              reset(() => setSearch(typed.trim()));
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
        {editing && (
          <NoteForm
            key={editing === "new" ? "new" : editing.id}
            options={options}
            note={editing === "new" ? undefined : editing}
            defaultClass={classId}
            onCancel={() => setEditing(null)}
            onSaved={() => {
              setMessage(editing === "new" ? "Note uploaded." : "Note updated.");
              setEditing(null);
              void list.reload();
            }}
          />
        )}
        <div className="grid gap-3 border-b border-line px-5 py-3 sm:grid-cols-2 lg:grid-cols-4 [&>*]:min-w-0">
          <Select aria-label="Class" value={classId} onChange={(e) => reset(() => (setClassId(e.target.value), setSubjectId(""), setChapterId("")))} className={inputClass}>
            <option value="">All classes</option>
            {options.map((c) => (
              <option key={c.id} value={c.id}>
                {c.label}
              </option>
            ))}
          </Select>
          <Select aria-label="Subject" value={subjectId} onChange={(e) => reset(() => (setSubjectId(e.target.value), setChapterId("")))} className={inputClass}>
            <option value="">All subjects</option>
            {subjects.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </Select>
          <Select aria-label="Chapter" value={chapterId} disabled={!subjectId} onChange={(e) => reset(() => setChapterId(e.target.value))} className={inputClass}>
            <option value="">All chapters</option>
            {chapters.map((c) => (
              <option key={c.id} value={c.id}>
                {c.title}
              </option>
            ))}
          </Select>
          <Select aria-label="Status" value={status} onChange={(e) => reset(() => setStatus(e.target.value))} className={inputClass}>
            <option value="">Published and drafts</option>
            <option value="published">Published</option>
            <option value="draft">Drafts</option>
          </Select>
        </div>
        <p className="px-5 pt-3 text-xs text-ink-2 empty:hidden" role="status">
          {message}
        </p>
        {list.data.length ? (
          <ul className="divide-y divide-line">
            {list.data.map((n) => (
              <NoteRow
                key={n.id}
                note={n}
                showClass
                actions={
                  <>
                    <button type="button" onClick={() => setEditing(n)} className={rowButton}>
                      Edit<span className="sr-only"> {n.title}</span>
                    </button>
                    <button type="button" onClick={() => void remove(n)} className={`${rowButton} text-danger`}>
                      Delete<span className="sr-only"> {n.title}</span>
                    </button>
                  </>
                }
              />
            ))}
          </ul>
        ) : (
          <EmptyState
            icon="📒"
            title={search || classId || subjectId || status ? "No notes match" : "No notes yet"}
            hint={options.length ? "Upload a PDF, document, slides or an image for a class." : "You have no classes to share notes with yet."}
          />
        )}
        {meta && meta.last_page > 1 && (
          <div className="flex items-center justify-between border-t border-line px-5 py-3 text-sm">
            <button type="button" disabled={page <= 1} onClick={() => setPage(page - 1)} className={rowButton}>
              Previous
            </button>
            <span className="text-ink-3">
              Page {page} of {meta.last_page}
            </span>
            <button type="button" disabled={page >= meta.last_page} onClick={() => setPage(page + 1)} className={rowButton}>
              Next
            </button>
          </div>
        )}
      </Panel>
    </div>
  );
}
