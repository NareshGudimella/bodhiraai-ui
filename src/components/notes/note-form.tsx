"use client";

import { useActionState, useEffect, useState } from "react";
import { CountedTextarea } from "@/components/counted-textarea";
import { Field, FormMessage, inputClass } from "@/components/form";
import { Select } from "@/components/select";
import { buttonClass, secondaryButtonClass } from "@/components/ui";
import { L } from "@/lib/input-limits";
import { saveNote } from "@/lib/notes-actions";
import { NOTE_ACCEPT, noteFileProblem, type Note, type NoteOptions } from "@/lib/notes";

/** not in legacy (2026-12-05): upload a study note, or edit one (`note`: the class stays, the file is optional). */
export function NoteForm({
  options,
  note,
  defaultClass,
  onSaved,
  onCancel,
}: {
  options: NoteOptions;
  note?: Note;
  defaultClass?: string;
  onSaved: () => void;
  onCancel: () => void;
}) {
  const [state, action, pending] = useActionState(saveNote, undefined);
  const e = state?.errors ?? {};
  const v = state?.values ?? {};
  const [classId, setClassId] = useState(String(note?.class_id ?? (v.class_id || defaultClass || options[0]?.id) ?? ""));
  const [subjectId, setSubjectId] = useState(String(note?.subject_id ?? v.subject_id ?? ""));
  const [chapterId, setChapterId] = useState(String(note?.chapter_id ?? v.chapter_id ?? ""));
  const [published, setPublished] = useState(note ? note.is_published : v.is_published !== "0");
  const [fileError, setFileError] = useState("");
  const subjects = options.find((c) => String(c.id) === classId)?.subjects ?? [];
  const chapters = subjects.find((s) => String(s.id) === subjectId)?.chapters ?? [];

  useEffect(() => {
    if (state?.ok) onSaved();
  }, [state, onSaved]);

  return (
    <form action={action} className="space-y-4 border-b border-line bg-primary-light/30 px-5 py-5">
      {note && <input type="hidden" name="note_id" value={note.public_id} />}
      <input type="hidden" name="is_published" value={published ? "1" : "0"} />
      <div className="grid gap-4 [&>*]:min-w-0 sm:grid-cols-3">
        <Field label="Class" error={e.class_id}>
          {note ? (
            <input value={note.class} disabled className={inputClass} readOnly />
          ) : (
            <Select
              name="class_id"
              required
              value={classId}
              onChange={(ev) => {
                setClassId(ev.target.value);
                setSubjectId("");
                setChapterId("");
              }}
              className={inputClass}
            >
              {options.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.label}
                </option>
              ))}
            </Select>
          )}
        </Field>
        <Field label="Subject (optional)" error={e.subject_id}>
          <Select
            name="subject_id"
            value={subjectId}
            onChange={(ev) => {
              setSubjectId(ev.target.value);
              setChapterId("");
            }}
            className={inputClass}
          >
            <option value="">All subjects</option>
            {subjects.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </Select>
        </Field>
        <Field label="Chapter (optional)" error={e.chapter_id}>
          <Select name="chapter_id" value={chapterId} onChange={(ev) => setChapterId(ev.target.value)} disabled={!subjectId} className={inputClass}>
            <option value="">Not chapter-specific</option>
            {chapters.map((c) => (
              <option key={c.id} value={c.id}>
                {c.title}
              </option>
            ))}
          </Select>
        </Field>
      </div>
      <Field label="Title" error={e.title}>
        <input name="title" required maxLength={L.title} defaultValue={note?.title ?? v.title} className={inputClass} />
      </Field>
      <Field label="Description (optional)" error={e.description}>
        <CountedTextarea name="description" rows={3} maxLength={5000} defaultValue={note?.description ?? v.description} className={inputClass} />
      </Field>
      <Field
        label={note ? "Replace the file (optional)" : "File"}
        error={e.file ?? (fileError ? [fileError] : undefined)}
        hint={note ? `Now: ${note.file_name}. PDF, Word, PowerPoint, Excel (up to 50 MB) or an image (up to 10 MB).` : "PDF, Word, PowerPoint, Excel (up to 50 MB) or an image: jpg, png, webp (up to 10 MB)."}
      >
        <input
          name="file"
          type="file"
          required={!note}
          accept={NOTE_ACCEPT}
          onChange={(ev) => {
            const problem = noteFileProblem(ev.currentTarget.files?.[0]);
            setFileError(problem);
            ev.currentTarget.setCustomValidity(problem);
          }}
          className="block w-full text-sm text-ink-2 file:mr-3 file:rounded-lg file:border-0 file:bg-primary-light file:px-3 file:py-1.5 file:text-sm file:text-brand"
        />
      </Field>
      <div className="flex flex-wrap items-center gap-3">
        <label className="mr-auto flex items-center gap-2 text-sm">
          <input type="checkbox" checked={published} onChange={(ev) => setPublished(ev.target.checked)} className="size-4 accent-[var(--brand)]" />
          Published <span className="text-xs text-ink-3">(students are notified; a draft stays hidden)</span>
        </label>
        <button type="button" onClick={onCancel} className={secondaryButtonClass}>
          Cancel
        </button>
        <button type="submit" disabled={pending || !!fileError} className={buttonClass}>
          {pending ? "Saving…" : note ? "Save changes" : "Upload note"}
        </button>
      </div>
      <FormMessage state={state} />
    </form>
  );
}
