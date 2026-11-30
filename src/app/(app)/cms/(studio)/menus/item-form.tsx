"use client";

import { Select } from "@/components/select";
import { useActionState } from "react";
import { Field, FormMessage, inputClass } from "@/components/form";
import { useCloseOnSuccess, useModalClose } from "@/components/kit-dialog";
import { buttonClass, secondaryButtonClass } from "@/components/ui";
import { saveMenuItem } from "@/lib/cms-actions";
import { L } from "@/lib/input-limits";
import { useAfterAction } from "../studio-browser";

/** The legacy "add item" form: label, URL, icon, target, parent, visible. */
export function ItemForm({
  menuKey,
  parents,
}: {
  menuKey: string;
  parents: { id: number; label: string }[];
}) {
  const after = useAfterAction();
  const [state, action, pending] = useActionState(
    after(saveMenuItem.bind(null, menuKey, null)),
    undefined,
  );
  useCloseOnSuccess(state);
  const close = useModalClose();
  const v = state?.ok ? undefined : state?.values;
  const e = state?.errors;
  return (
    <form action={action} className="space-y-4">
      <Field label="Label" error={e?.label}>
        <input
          key={`l${v?.label}`}
          name="label"
          defaultValue={v?.label}
          required
          autoFocus
          maxLength={120}
          className={inputClass}
        />
      </Field>
      <Field label="URL" error={e?.url}>
        <input
          key={`u${v?.url}`}
          name="url"
          defaultValue={v?.url}
          placeholder="/about or https://…"
          required
          maxLength={L.urlShort}
          className={inputClass}
        />
      </Field>
      <Field label="Icon (optional)" error={e?.icon}>
        <input
          key={`i${v?.icon}`}
          name="icon"
          defaultValue={v?.icon}
          placeholder="fa-house"
          maxLength={60}
          className={inputClass}
        />
      </Field>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Open in" error={e?.target}>
          <Select
            key={`t${v?.target}`}
            name="target"
            defaultValue={v?.target ?? "_self"}
            className={inputClass}
          >
            <option value="_self">Same tab</option>
            <option value="_blank">New tab</option>
          </Select>
        </Field>
        <Field label="Parent" error={e?.parent_id}>
          <Select
            key={`p${v?.parent_id}`}
            name="parent_id"
            defaultValue={v?.parent_id ?? ""}
            className={inputClass}
          >
            <option value="">— Top level —</option>
            {parents.map((p) => (
              <option key={p.id} value={p.id}>
                {p.label}
              </option>
            ))}
          </Select>
        </Field>
      </div>
      <label className="flex items-center gap-2 text-sm text-ink-2">
        <input type="hidden" name="is_active" value="0" />
        <input type="checkbox" name="is_active" value="1" defaultChecked />{" "}
        Visible
      </label>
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
        <button type="submit" disabled={pending} className={buttonClass}>
          {pending ? "Adding…" : "Add item"}
        </button>
      </div>
    </form>
  );
}
