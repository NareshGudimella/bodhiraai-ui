"use client";

import { Select } from "@/components/select";
import { useActionState, useEffect, useRef, useState } from "react";
import { Field, FormMessage, inputClass } from "@/components/form";
import { buttonClass } from "@/components/ui";
import { saveSyllabus } from "@/lib/super-actions";
import { BOARD_TYPES, GRID_GRADES, TERM_PRESETS, boardShort, suggestedName, yearPresets } from "@/lib/boards";
import { L, N, numberProps } from "@/lib/input-limits";
import { CountedTextarea } from "@/components/counted-textarea";
import Link from "next/link";
import type { Board, Syllabus } from "@/lib/super-api";
import { syllabusPath } from "@/lib/boards";

/** The fields of a syllabus that must be unique together (the API's index; citext, so case-insensitive). */
export type SyllabusKey = Pick<Syllabus, "id" | "slug" | "name" | "board" | "grade" | "academic_year" | "term">;
const norm = (x?: string | null) => (x ?? "").trim().toLowerCase();

type Values = Partial<Record<"board" | "grade" | "academic_year" | "term" | "name" | "description" | "sort_order" | "is_active", string>>;

/** Presets as toggle chips next to a free-entry input; the input is the value that is sent. */
function PresetInput({ label, name, value, onChange, presets, error, hint, pattern, maxLength, placeholder }: {
  label: string; name: string; value: string; onChange: (v: string) => void; presets: string[]; error?: string[]; hint: string;
  pattern?: string; maxLength: number; placeholder: string;
}) {
  return (
    <fieldset className="min-w-0">
      <legend className="mb-1.5 text-sm font-medium text-ink">{label} <span className="font-normal text-ink-3">(optional)</span></legend>
      <div className="mb-2 flex flex-wrap gap-1.5">
        {presets.map((p) => (
          <button
            key={p}
            type="button"
            aria-pressed={value === p}
            onClick={() => onChange(value === p ? "" : p)}
            className={`rounded-full px-2.5 py-1 text-xs font-medium ring-1 ring-inset transition ${value === p ? "bg-brand text-on-brand ring-brand" : "bg-card text-ink-2 ring-line hover:bg-primary-light"}`}
          >
            {p}
          </button>
        ))}
      </div>
      <input
        name={name}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        pattern={pattern}
        maxLength={maxLength}
        placeholder={placeholder}
        aria-label={`${label}, or type your own`}
        aria-invalid={error?.[0] ? true : undefined}
        className={inputClass}
      />
      {error?.[0] ? <p role="alert" className="mt-1.5 text-xs font-medium text-danger">{error[0]}</p> : <p className="mt-1.5 text-xs text-ink-3">{hint}</p>}
    </fieldset>
  );
}

/** not in legacy: board (from the API), class 1-10, optional academic year and term; the name is suggested from them. */
export function SyllabusForm({ id, boards, existing = [], initial = {}, onSaved }: { id?: number; boards: Board[]; existing?: SyllabusKey[]; initial?: Values; onSaved?: () => void }) {
  const [state, action, pending] = useActionState(saveSyllabus.bind(null, id ?? null), undefined);
  // A save that succeeded redirects, so the action state stays the same object; an error replaces it.
  const was = useRef<{ pending: boolean; state: typeof state }>({ pending, state });
  useEffect(() => {
    if (was.current.pending && !pending && state === was.current.state) onSaved?.();
    was.current = { pending, state };
  }, [pending, state, onSaved]);
  const e = state?.errors ?? {};
  const v: Values = { ...initial, ...state?.values };
  const [board, setBoard] = useState(v.board ?? "");
  const [grade, setGrade] = useState(v.grade ?? "");
  const [year, setYear] = useState(v.academic_year ?? "");
  const [term, setTerm] = useState(v.term ?? "");
  const [name, setName] = useState(v.name ?? "");
  // The name follows the other fields until it is typed in (an existing syllabus keeps its name).
  const [typed, setTyped] = useState(!!v.name);
  const selected = boards.find((b) => b.code === board);
  const suggestion = suggestedName(selected ? boardShort(selected) : board, grade, year, term);
  const shownName = typed ? name : suggestion;
  // Live duplicate check; the API still refuses it on save (422 on `grade`).
  const duplicate = board && grade
    ? existing.find((x) => x.id !== id && norm(x.board) === norm(board) && norm(x.grade) === norm(grade) && norm(x.academic_year) === norm(year) && norm(x.term) === norm(term))
    : undefined;
  // A switched-off board stays selectable for the syllabi already on it; a class beyond 10 for the same reason.
  const options = boards.filter((b) => b.is_active || b.code === initial.board);
  const grades = grade && !GRID_GRADES.includes(grade) ? [...GRID_GRADES, grade] : GRID_GRADES;
  return (
    <form action={action} className="@container space-y-4">
      <div className="grid items-start gap-4 [&>*]:min-w-0 @md:grid-cols-2 @4xl:grid-cols-4">
        <Field label="Board" error={e.board}>
          <Select name="board" required value={board} onChange={(ev) => setBoard(ev.target.value)} className={inputClass}>
            <option value="" disabled>Select a board</option>
            {BOARD_TYPES.map(([t, l]) => {
              const list = options.filter((b) => b.type === t);
              return list.length ? <optgroup key={t} label={l}>{list.map((b) => <option key={b.code} value={b.code}>{b.name} ({b.code})</option>)}</optgroup> : null;
            })}
          </Select>
        </Field>
        <Field label="Class" error={e.grade}>
          <Select name="grade" required value={grade} onChange={(ev) => setGrade(ev.target.value)} className={inputClass}>
            <option value="" disabled>Select a class</option>
            {grades.map((g) => <option key={g} value={g}>Class {g}</option>)}
          </Select>
        </Field>
        <PresetInput
          label="Academic year" name="academic_year" value={year} onChange={setYear} presets={yearPresets()} error={e.academic_year}
          hint="Like 2025-26. Leave blank for a syllabus that is not tied to a year." pattern="\d{4}-\d{2}" maxLength={7} placeholder="2025-26"
        />
        <PresetInput
          label="Term" name="term" value={term} onChange={setTerm} presets={TERM_PRESETS} error={e.term}
          hint="Pick one or type your own." maxLength={40} placeholder="Semester 1"
        />
      </div>
      <Field label="Name" error={e.name} hint={typed ? undefined : "Suggested from the board, class, year and term. Type to change it."}>
        <input
          name="name"
          maxLength={L.name}
          value={shownName}
          onChange={(ev) => { setTyped(true); setName(ev.target.value); }}
          className={inputClass}
        />
      </Field>
      <div key={JSON.stringify(state?.values ?? null)} className="space-y-4">
      <Field label="Description" error={e.description}><CountedTextarea name="description" rows={2} maxLength={L.description} defaultValue={v.description} className={inputClass} /></Field>
      <div className="grid gap-4 [&>*]:min-w-0 @md:grid-cols-2">
        <Field label="Sort order" error={e.sort_order}>
          <input name="sort_order" {...numberProps(N.sortOrder)} required defaultValue={v.sort_order ?? "0"} className={inputClass} />
        </Field>
        <Field label="Status" error={e.is_active}>
          <Select name="is_active" defaultValue={v.is_active ?? "1"} className={inputClass}>
            <option value="1">Active (visible to schools &amp; students)</option>
            <option value="0">Inactive (hidden)</option>
          </Select>
        </Field>
      </div>
      </div>
      {duplicate && (
        <p role="alert" className="rounded-lg bg-warning-light px-3 py-2 text-sm text-ink ring-1 ring-inset ring-warning/30">
          This board and class already have a syllabus {year || term ? "for this year and term" : "with no year or term"}:{" "}
          <Link href={syllabusPath(duplicate)} className="font-medium underline">{duplicate.name}</Link>. Change the academic year or term, or open that one.
        </p>
      )}
      <FormMessage state={state} />
      <button disabled={pending || !!duplicate} className={`${buttonClass} disabled:cursor-not-allowed disabled:opacity-60`}>{pending ? "Saving…" : id ? "Save syllabus" : "Create syllabus"}</button>
    </form>
  );
}
