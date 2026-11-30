"use client";

import { Select } from "@/components/select";
import { useActionState, useEffect } from "react";
import { Field, FormMessage, inputClass } from "@/components/form";
import { buttonClass, secondaryButtonClass } from "@/components/ui";
import { useCloseOnSuccess, useModalClose } from "@/components/kit-dialog";
import { createQuiz, updateQuiz } from "@/lib/content-actions";
import { L, N, numberProps } from "@/lib/input-limits";
import { CountedTextarea } from "@/components/counted-textarea";

type Option = {
  id: number;
  name?: string;
  title?: string;
  grade?: string | null;
};
type Values = Partial<
  Record<
    | "title"
    | "description"
    | "subject_id"
    | "chapter_id"
    | "duration_min"
    | "pass_marks"
    | "is_published",
    string
  >
>;

/** Create (quiz builder) or edit (quiz page) form. */
export function QuizForm({
  quizId,
  subjects,
  chapters,
  initial = {},
  readiness = [],
  onSaved,
}: {
  quizId?: number;
  subjects: Option[];
  chapters?: Option[];
  initial?: Values;
  readiness?: string[];
  onSaved?: () => unknown;
}) {
  const [state, action, pending] = useActionState(
    quizId ? updateQuiz.bind(null, quizId) : createQuiz,
    undefined,
  );
  const close = useModalClose();
  useCloseOnSuccess(state);
  useEffect(() => {
    if (state?.ok) void onSaved?.();
  }, [state]); // eslint-disable-line react-hooks/exhaustive-deps -- once per result; `onSaved` is often a new function each render
  const e = state?.errors ?? {};
  const v: Values = {
    ...initial,
    ...(state?.ok === false ? state.values : {}),
  };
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
          maxLength={L.title}
          defaultValue={v.title}
          className={inputClass}
        />
      </Field>
      <Field label="Description" error={e.description}>
        <CountedTextarea
          name="description"
          rows={2}
          maxLength={L.description}
          defaultValue={v.description}
          className={inputClass}
        />
      </Field>
      <Field label="Subject" error={e.subject_id}>
        <Select
          name="subject_id"
          defaultValue={v.subject_id ?? ""}
          className={inputClass}
        >
          <option value="">—</option>
          {subjects.map((s) => (
            <option key={s.id} value={s.id}>
              {s.name}
              {s.grade ? ` (Grade ${s.grade})` : ""}
            </option>
          ))}
        </Select>
      </Field>
      {chapters && (
        <Field
          label="Chapter"
          error={e.chapter_id}
          hint="Chapters of the saved subject"
        >
          <Select
            name="chapter_id"
            defaultValue={v.chapter_id ?? ""}
            className={inputClass}
          >
            <option value="">—</option>
            {chapters.map((c) => (
              <option key={c.id} value={c.id}>
                {c.title}
              </option>
            ))}
          </Select>
        </Field>
      )}
      <div className="grid grid-cols-2 gap-3">
        <Field label="Minutes" error={e.duration_min}>
          <input
            name="duration_min"
            {...numberProps(N.quizMinutes)}
            required
            defaultValue={v.duration_min ?? "15"}
            className={inputClass}
          />
        </Field>
        <Field label="Pass marks" error={e.pass_marks}>
          <input
            name="pass_marks"
            {...numberProps(N.passMarks)}
            defaultValue={v.pass_marks ?? "0"}
            className={inputClass}
          />
        </Field>
      </div>
      {quizId && (
        <div>
          {/* not in legacy (2026-11-29): the API refuses to publish an incomplete quiz; show every reason it gives. */}
          <Field
            label="Status"
            hint={
              readiness.length > 0 && initial.is_published !== "1"
                ? `Complete the checklist to publish (${readiness.length} to fix).`
                : undefined
            }
          >
            <Select
              name="is_published"
              defaultValue={v.is_published ?? "0"}
              className={inputClass}
              aria-invalid={!!e.is_published}
              aria-describedby={
                e.is_published ? "quiz-publish-errors" : undefined
              }
            >
              <option value="0">Draft</option>
              <option value="1">Published</option>
            </Select>
          </Field>
          {!!e.is_published?.length && (
            <ul
              id="quiz-publish-errors"
              className="mt-1.5 list-disc space-y-0.5 pl-5 text-xs font-medium text-danger"
            >
              {e.is_published.map((m) => (
                <li key={m}>{m}</li>
              ))}
            </ul>
          )}
        </div>
      )}
      <FormMessage state={state} />
      <div className="flex justify-end gap-2 border-t border-line pt-4">
        {close && (
          <button
            type="button"
            onClick={close}
            className={secondaryButtonClass}
          >
            Cancel
          </button>
        )}
        <button disabled={pending} className={buttonClass}>
          {pending ? "Saving…" : quizId ? "Save test" : "Create test"}
        </button>
      </div>
    </form>
  );
}
