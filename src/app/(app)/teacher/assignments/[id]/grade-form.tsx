"use client";

import { useState, type FormEvent } from "react";
import { FormMessage, inputClass } from "@/components/form";
import { buttonClass } from "@/components/ui";
import { BrowserApiError, browserApi } from "@/lib/browser-api";
import { L, numberProps } from "@/lib/input-limits";

/** Score and feedback for one hand-in, saved straight to the API (2026-11-30: from the browser, not in legacy); `onSaved` reloads the assignment. */
export function GradeForm({
  submissionId,
  maxMarks,
  score,
  feedback,
  onSaved,
}: {
  submissionId: number;
  maxMarks: number;
  score: number | null;
  feedback: string | null;
  onSaved: () => void;
}) {
  const [busy, setBusy] = useState(false);
  const [state, setState] = useState<{ ok: boolean; message: string }>();
  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    setBusy(true);
    setState(undefined);
    try {
      await browserApi(`/teacher/submissions/${submissionId}/grade`, {
        body: { score: form.get("score"), feedback: form.get("feedback") },
      });
      setState({ ok: true, message: "Graded." });
      onSaved();
    } catch (err) {
      setState({
        ok: false,
        message:
          err instanceof BrowserApiError
            ? (err.errors?.score?.[0] ?? err.message)
            : "Could not save the grade.",
      });
    } finally {
      setBusy(false);
    }
  };
  return (
    <form
      onSubmit={(e) => void submit(e)}
      className="flex flex-wrap items-end gap-2"
    >
      <label className="w-32 text-xs">
        <span className="mb-1 block font-medium text-ink-3">
          Score <span className="sr-only">out of {maxMarks}</span>
          <span aria-hidden>/ {maxMarks}</span>
        </span>
        {/* The max is a UI-only cap: legacy's grade form had it as an HTML attribute and its server accepted any integer >= 0. */}
        <input
          name="score"
          {...numberProps([0, Math.min(maxMarks, L.scoreMax)])}
          defaultValue={score ?? ""}
          placeholder={`0–${maxMarks}`}
          required
          className={inputClass}
        />
      </label>
      <label className="min-w-48 flex-1 text-xs">
        <span className="mb-1 block font-medium text-ink-3">Feedback</span>
        <input
          name="feedback"
          maxLength={L.feedback}
          defaultValue={feedback ?? ""}
          placeholder="Optional note for the student"
          className={inputClass}
        />
      </label>
      <button type="submit" disabled={busy} className={buttonClass}>
        {busy ? "Saving…" : "Save grade"}
      </button>
      <div className="w-full empty:hidden">
        <FormMessage state={state} />
      </div>
    </form>
  );
}
