"use client";

import { Select } from "@/components/select";
import {
  useActionState,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { Field, FormMessage, inputClass } from "@/components/form";
import { buttonClass, secondaryButtonClass } from "@/components/ui";
import { createChapter, updateChapter } from "@/lib/content-actions";
import { L, N, numberProps } from "@/lib/input-limits";
import { CountedTextarea } from "@/components/counted-textarea";

function ChapterForm({
  subjectId,
  nextPosition,
  onSaved,
  onCancel,
}: {
  subjectId: number;
  nextPosition?: number;
  onSaved: () => void;
  onCancel: () => void;
}) {
  const [state, action, pending] = useActionState(
    createChapter.bind(null, subjectId),
    undefined,
  );
  const e = state?.errors ?? {};
  const v = state?.ok === false ? (state.values ?? {}) : {};
  useEffect(() => {
    if (state?.ok) onSaved();
  }, [state]); // eslint-disable-line react-hooks/exhaustive-deps -- once per result; `onSaved` is often a new function each render
  return (
    <form
      action={action}
      className="space-y-4"
      key={JSON.stringify(state ?? null)}
    >
      <Field label="Title" error={e.title}>
        <input
          name="title"
          required
          autoFocus
          maxLength={L.title}
          defaultValue={v.title}
          placeholder="e.g. Chapter 4: Networks"
          className={inputClass}
        />
      </Field>
      <Field label="Description" error={e.description}>
        <CountedTextarea
          name="description"
          rows={3}
          maxLength={L.description}
          defaultValue={v.description}
          className={inputClass}
        />
      </Field>
      <div className="grid grid-cols-2 gap-3">
        <Field
          label="Position"
          error={e.sort_order}
          hint={
            nextPosition
              ? `Blank: adds as ${nextPosition}`
              : "Blank: add at the end"
          }
        >
          <input
            name="sort_order"
            {...numberProps(N.sortOrderContent)}
            defaultValue={v.sort_order}
            placeholder={nextPosition ? String(nextPosition) : undefined}
            className={inputClass}
          />
        </Field>
        <Field
          label="Status"
          error={e.is_published}
          hint="Goes live once it has a description and a published lesson"
        >
          <Select
            name="is_published"
            defaultValue={v.is_published ?? "1"}
            className={inputClass}
          >
            <option value="1">Publish when ready</option>
            <option value="0">Draft</option>
          </Select>
        </Field>
      </div>
      {state?.ok === false && <FormMessage state={state} />}
      <div className="flex justify-end gap-2 border-t border-line pt-4">
        <button
          type="button"
          onClick={onCancel}
          className={secondaryButtonClass}
        >
          Cancel
        </button>
        <button disabled={pending} className={buttonClass}>
          {pending ? "Adding…" : "Add chapter"}
        </button>
      </div>
    </form>
  );
}

/** "+ New chapter" button that opens the form in a modal dialog; it closes after a successful add. not in legacy */
export function NewChapterButton({
  subjectId,
  nextPosition,
  className,
  onSaved,
  children = "+ New chapter",
}: {
  subjectId: number;
  nextPosition?: number;
  className: string;
  onSaved?: () => void;
  children?: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState(false);
  const [round, setRound] = useState(0); // a fresh form (and action state) each time it opens
  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);
  const close = () => setOpen(false);
  return (
    <>
      <button
        type="button"
        onClick={() => {
          setRound((r) => r + 1);
          setOpen(true);
        }}
        className={className}
      >
        {children}
      </button>
      <dialog
        ref={ref}
        onClose={close}
        onClick={(ev) => {
          if (ev.target === ref.current) close();
        }}
        aria-labelledby="new-chapter-title"
        className="m-auto w-[min(32rem,calc(100vw-2rem))] rounded-2xl bg-card p-0 text-ink shadow-2xl ring-1 ring-line backdrop:bg-ink/40 backdrop:backdrop-blur-sm"
      >
        {open && (
          <div className="p-6">
            <h2
              id="new-chapter-title"
              className="text-lg font-semibold tracking-tight"
            >
              New chapter
            </h2>
            <p className="mb-5 mt-0.5 text-sm text-ink-3">
              Add it, then open it to add lessons.
            </p>
            <ChapterForm
              key={round}
              subjectId={subjectId}
              nextPosition={nextPosition}
              onSaved={() => {
                close();
                onSaved?.();
              }}
              onCancel={close}
            />
          </div>
        )}
      </dialog>
    </>
  );
}

type Editable = {
  id: number | string;
  title: string;
  description: string | null;
  sort_order: number;
};

function EditChapterForm({
  chapter,
  onSaved,
  onCancel,
}: {
  chapter: Editable;
  onSaved: () => void;
  onCancel: () => void;
}) {
  const [state, action, pending] = useActionState(
    updateChapter.bind(null, chapter.id),
    undefined,
  );
  const e = state?.errors ?? {};
  const v = state?.ok === false ? (state.values ?? {}) : {};
  useEffect(() => {
    if (state?.ok) onSaved();
  }, [state]); // eslint-disable-line react-hooks/exhaustive-deps -- once per result; `onSaved` is often a new function each render
  return (
    <form
      action={action}
      className="space-y-4"
      key={JSON.stringify(state ?? null)}
    >
      <Field label="Title" error={e.title}>
        <input
          name="title"
          required
          autoFocus
          maxLength={L.title}
          defaultValue={v.title ?? chapter.title}
          className={inputClass}
        />
      </Field>
      <Field
        label="Description"
        error={e.description}
        hint="Needed to publish: what this chapter covers"
      >
        <CountedTextarea
          name="description"
          rows={4}
          maxLength={L.description}
          defaultValue={v.description ?? chapter.description ?? ""}
          className={inputClass}
        />
      </Field>
      <Field label="Position" error={e.sort_order}>
        <input
          name="sort_order"
          {...numberProps(N.sortOrderContent)}
          defaultValue={v.sort_order ?? String(chapter.sort_order)}
          className={inputClass}
        />
      </Field>
      {state?.ok === false && <FormMessage state={state} />}
      <div className="flex justify-end gap-2 border-t border-line pt-4">
        <button
          type="button"
          onClick={onCancel}
          className={secondaryButtonClass}
        >
          Cancel
        </button>
        <button disabled={pending} className={buttonClass}>
          {pending ? "Saving…" : "Save chapter"}
        </button>
      </div>
    </form>
  );
}

/** not in legacy (2026-11-29): "Edit chapter" in a modal (title, description, position). */
export function EditChapterButton({
  chapter,
  className,
  onSaved,
}: {
  chapter: Editable;
  className: string;
  onSaved?: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState(false);
  const [round, setRound] = useState(0);
  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);
  const close = () => setOpen(false);
  return (
    <>
      <button
        type="button"
        onClick={() => {
          setRound((r) => r + 1);
          setOpen(true);
        }}
        className={className}
      >
        Edit chapter
      </button>
      <dialog
        ref={ref}
        onClose={close}
        onClick={(ev) => {
          if (ev.target === ref.current) close();
        }}
        aria-labelledby="edit-chapter-title"
        className="m-auto w-[min(32rem,calc(100vw-2rem))] rounded-2xl bg-card p-0 text-ink shadow-2xl ring-1 ring-line backdrop:bg-ink/40 backdrop:backdrop-blur-sm"
      >
        {open && (
          <div className="p-6">
            <h2
              id="edit-chapter-title"
              className="text-lg font-semibold tracking-tight"
            >
              Edit chapter
            </h2>
            <p className="mb-5 mt-0.5 text-sm text-ink-3">
              Title, description and position in the subject.
            </p>
            <EditChapterForm
              key={round}
              chapter={chapter}
              onSaved={() => {
                close();
                onSaved?.();
              }}
              onCancel={close}
            />
          </div>
        )}
      </dialog>
    </>
  );
}
