"use client";

import { Select } from "@/components/select";
import { useActionState, useEffect, useState } from "react";
import { Field, FormMessage, inputClass } from "@/components/form";
import { buttonClass, secondaryButtonClass } from "@/components/ui";
import { useCloseOnSuccess, useModalClose } from "@/components/kit-dialog";
import { addQuestion } from "@/lib/content-actions";
import { L, N, numberProps } from "@/lib/input-limits";
import { CountedTextarea } from "@/components/counted-textarea";

const KEYS = ["A", "B", "C", "D"];

export function QuestionForm({
  quizId,
  onSaved,
}: {
  quizId: number;
  onSaved?: () => unknown;
}) {
  const [state, action, pending] = useActionState(
    addQuestion.bind(null, quizId),
    undefined,
  );
  const close = useModalClose();
  useCloseOnSuccess(state);
  useEffect(() => {
    if (state?.ok) void onSaved?.();
  }, [state]); // eslint-disable-line react-hooks/exhaustive-deps -- once per result; `onSaved` is often a new function each render
  const e = state?.errors ?? {};
  const v = state?.ok === false ? (state.values ?? {}) : {};
  const [type, setType] = useState(v.type ?? "mcq");
  const optionError = Object.entries(e).find(([k]) =>
    k.startsWith("options"),
  )?.[1];
  return (
    <form
      action={action}
      className="space-y-4"
      key={JSON.stringify(state ?? null)}
    >
      <Field label="Question" error={e.body}>
        <CountedTextarea
          name="body"
          rows={2}
          required
          maxLength={L.questionBody}
          defaultValue={v.body}
          className={inputClass}
        />
      </Field>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Type" error={e.type}>
          <Select
            name="type"
            value={type}
            onChange={(ev) => setType(ev.target.value)}
            className={inputClass}
          >
            <option value="mcq">Multiple choice</option>
            <option value="tf">True / false</option>
            <option value="short">Short answer</option>
          </Select>
        </Field>
        <Field label="Marks" error={e.marks}>
          <input
            name="marks"
            {...numberProps(N.questionMarks)}
            required
            defaultValue={v.marks ?? "1"}
            className={inputClass}
          />
        </Field>
      </div>
      {type !== "short" && (
        <fieldset className="space-y-2">
          <legend className="mb-1 text-sm font-medium text-ink-2">
            Options
          </legend>
          {(type === "tf" ? ["True", "False"] : ["", "", "", ""]).map(
            (d, i) => (
              <label
                key={`${type}-${i}`}
                className="flex items-center gap-2 text-sm"
              >
                <span className="w-5 text-ink-3">{KEYS[i]}</span>
                <input
                  name="options[]"
                  maxLength={L.option}
                  defaultValue={d}
                  className={inputClass}
                />
              </label>
            ),
          )}
          {optionError?.[0] && (
            <p className="text-xs text-danger">{optionError[0]}</p>
          )}
        </fieldset>
      )}
      <Field
        label="Correct answer"
        error={e.correct_answer}
        hint={
          type === "short"
            ? "The expected answer"
            : "Option letters, comma-separated (e.g. A or A, C)"
        }
      >
        <input
          name="correct_answer"
          required
          maxLength={L.correctAnswer}
          defaultValue={v.correct_answer}
          className={inputClass}
        />
      </Field>
      <Field label="Explanation" error={e.explanation}>
        <CountedTextarea
          name="explanation"
          rows={2}
          maxLength={L.explanation}
          defaultValue={v.explanation}
          className={inputClass}
        />
      </Field>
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
          {pending ? "Adding…" : "Add question"}
        </button>
      </div>
    </form>
  );
}
