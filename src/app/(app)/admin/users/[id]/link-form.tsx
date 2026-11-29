"use client";

import { Select } from "@/components/select";
import { useActionState } from "react";
import { Field, FormMessage, inputClass } from "@/components/form";
import { useCloseOnSuccess, useModalClose } from "@/components/kit-dialog";
import { buttonClass, secondaryButtonClass } from "@/components/ui";
import { linkUser } from "@/lib/admin-actions";
import { L } from "@/lib/input-limits";

/** Link a parent to a student (or the reverse); opens in a ModalButton and closes once linked. */
export function LinkForm({
  userId,
  otherKey,
  options,
}: {
  userId: number;
  otherKey: "student_id" | "parent_id";
  options: { id: number; name: string; grade?: string | null; phone?: string | null }[];
}) {
  const [state, action, pending] = useActionState(linkUser.bind(null, userId, otherKey), undefined);
  useCloseOnSuccess(state);
  const close = useModalClose();
  const e = state?.errors ?? {};
  const v = state?.ok === false ? (state.values ?? {}) : {};
  return (
    <form action={action} className="space-y-4" key={JSON.stringify(v)}>
      <Field label={otherKey === "student_id" ? "Student" : "Parent"} error={e[otherKey]}>
        <Select name={otherKey} required defaultValue={v[otherKey]} className={inputClass}>
          {options.map((o) => (
            <option key={o.id} value={o.id}>
              {o.name}{o.grade ? ` (Grade ${o.grade})` : ""}{o.phone ? ` · ${o.phone}` : ""}
            </option>
          ))}
        </Select>
      </Field>
      <Field label="Relation" error={e.relation} hint="Optional: how they are related.">
        <input name="relation" maxLength={L.relation} defaultValue={v.relation} placeholder="mother, father…" className={inputClass} />
      </Field>
      {state?.ok === false && <FormMessage state={state} />}
      <div className="flex justify-end gap-2 border-t border-line pt-4">
        {close && <button type="button" onClick={close} className={secondaryButtonClass}>Cancel</button>}
        <button disabled={pending} className={buttonClass}>{pending ? "Linking…" : "Link"}</button>
      </div>
    </form>
  );
}
