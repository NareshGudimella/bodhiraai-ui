"use client";

import { useActionState } from "react";
import { Field, FormMessage, inputClass } from "@/components/form";
import { useCloseOnSuccess, useModalClose } from "@/components/kit-dialog";
import { Select } from "@/components/select";
import { buttonClass, secondaryButtonClass } from "@/components/ui";
import type { FormState } from "@/lib/action-result";
import { browserApi } from "@/lib/browser-api";
import { pickForm, useOnOk, writeForm } from "../../browser-kit";

/** Stored lowercase, as the admin people pages (admin/people/link-form.tsx) store it. */
const RELATIONS = [
  "mother",
  "father",
  "guardian",
  "grandmother",
  "grandfather",
  "brother",
  "sister",
  "uncle",
  "aunt",
  "other",
];

/**
 * 2026-11-30: "Link a parent" to an individual student, saved from the browser (a copy of the existing-parent
 * form in admin/people/link-form.tsx, which saves through a Server Action). Opens in a ModalButton; `onChanged` reloads the page's data.
 */
export function LinkParentForm({
  userId,
  options,
  onChanged,
}: {
  userId: number;
  options: {
    id: number;
    name: string;
    grade?: string | null;
    phone?: string | null;
  }[];
  onChanged: () => void;
}) {
  const [state, action, pending] = useActionState(
    async (_: FormState, form: FormData) =>
      writeForm(
        () =>
          browserApi(`/admin/users/${userId}/links`, {
            method: "POST",
            body: pickForm(form, ["parent_id", "relation"]),
          }),
        form,
        "Something went wrong. Try again.",
        "Saved.",
      ),
    undefined,
  );
  useCloseOnSuccess(state);
  useOnOk(state, onChanged);
  const close = useModalClose();
  const e = state?.errors ?? {};
  const v = state?.ok === false ? (state.values ?? {}) : {};
  return (
    <form action={action} className="space-y-4" key={JSON.stringify(v)}>
      <Field label="Parent" error={e.parent_id}>
        <Select
          name="parent_id"
          required
          defaultValue={v.parent_id}
          className={inputClass}
        >
          {options.map((o) => (
            <option key={o.id} value={o.id}>
              {o.name}
              {o.grade ? ` (Grade ${o.grade})` : ""}
              {o.phone ? ` · ${o.phone}` : ""}
            </option>
          ))}
        </Select>
      </Field>
      <Field
        label="Relation"
        error={e.relation}
        hint="Optional: how they are related."
      >
        <Select
          name="relation"
          defaultValue={v.relation ?? ""}
          className={inputClass}
        >
          <option value="">Not specified</option>
          {RELATIONS.map((r) => (
            <option key={r} value={r}>
              {r[0].toUpperCase() + r.slice(1)}
            </option>
          ))}
        </Select>
      </Field>
      {state?.ok === false && <FormMessage state={state} />}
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
          {pending ? "Linking…" : "Link"}
        </button>
      </div>
    </form>
  );
}
