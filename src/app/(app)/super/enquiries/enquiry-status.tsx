"use client";

import { Select } from "@/components/select";
import { useActionState } from "react";
import type { FormState } from "@/lib/action-result";
import { browserApi } from "@/lib/browser-api";
import { pickForm, writeForm } from "../browser-kit";

const STATUSES = ["new", "contacted", "enrolled", "closed"];

/** Status select that saves on change (from the browser, 2026-11-30); `onSaved` reloads the counts. */
export function EnquiryStatus({
  id,
  status,
  onSaved,
}: {
  id: number;
  status: string;
  onSaved: () => void;
}) {
  const [state, action, pending] = useActionState(
    async (_: FormState, form: FormData) => {
      const r = await writeForm(
        () =>
          browserApi(`/super/enquiries/${id}`, {
            method: "PATCH",
            body: pickForm(form, ["status"]),
          }),
        form,
        "Could not save the status.",
        "Saved.",
      );
      if (r.ok) onSaved();
      return r;
    },
    undefined,
  );
  return (
    <form action={action} className="flex items-center gap-2">
      <label className="sr-only" htmlFor={`enq-${id}`}>
        Status
      </label>
      <Select
        id={`enq-${id}`}
        name="status"
        defaultValue={status}
        disabled={pending}
        onChange={(e) => e.currentTarget.form?.requestSubmit()}
        className="rounded-lg border border-line bg-card px-2.5 py-1.5 text-sm font-medium capitalize text-ink shadow-xs"
      >
        {STATUSES.map((s) => (
          <option key={s} value={s}>
            {s}
          </option>
        ))}
      </Select>
      {state?.ok === false && (
        <span className="text-xs text-danger">{state.message}</span>
      )}
    </form>
  );
}
