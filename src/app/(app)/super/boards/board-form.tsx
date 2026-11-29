"use client";

import { Select } from "@/components/select";
import { useActionState } from "react";
import { Field, FormMessage, inputClass } from "@/components/form";
import Link from "next/link";
import { buttonClass, secondaryButtonClass } from "@/components/ui";
import { useEditClose } from "../institutions/read-only-panel";
import { saveBoard } from "@/lib/super-actions";
import { BOARD_TYPES } from "@/lib/boards";
import { L, N, numberProps } from "@/lib/input-limits";

type Values = Partial<Record<"code" | "name" | "type" | "state" | "sort_order" | "is_active", string>>;

/** not in legacy: add or edit a board. The code is fixed once created (syllabi point at it). */
export function BoardForm({ id, initial = {} }: { id?: number; initial?: Values }) {
  const [state, action, pending] = useActionState(saveBoard.bind(null, id ?? null), undefined);
  const e = state?.errors ?? {};
  const close = useEditClose();
  const v: Values = { ...initial, ...state?.values };
  return (
    <form action={action} className="space-y-4" key={JSON.stringify(v)}>
      <div className="grid gap-3 [&>*]:min-w-0 sm:grid-cols-2">
        <Field label="Code" error={e.code} hint={id ? "The code cannot change." : "Letters, digits and underscores, like STATE_GA."}>
          <input name="code" required={!id} readOnly={!!id} maxLength={L.boardCatalogue} defaultValue={v.code} className={`${inputClass} ${id ? "bg-primary-light" : ""}`} />
        </Field>
        <Field label="Type" error={e.type}>
          <Select name="type" defaultValue={v.type ?? "state"} className={inputClass}>
            {BOARD_TYPES.map(([t, l]) => <option key={t} value={t}>{l}</option>)}
          </Select>
        </Field>
      </div>
      <Field label="Name" error={e.name}><input name="name" required maxLength={L.name} defaultValue={v.name} className={inputClass} placeholder="Goa State Board" /></Field>
      <Field label="State" error={e.state} hint="For state boards.">
        <input name="state" maxLength={60} defaultValue={v.state} className={inputClass} />
      </Field>
      <div className="grid gap-3 [&>*]:min-w-0 sm:grid-cols-2">
        <Field label="Sort order" error={e.sort_order}>
          <input name="sort_order" {...numberProps(N.sortOrder)} required defaultValue={v.sort_order ?? "0"} className={inputClass} />
        </Field>
        <Field label="Status" error={e.is_active}>
          <Select name="is_active" defaultValue={v.is_active ?? "1"} className={inputClass}>
            <option value="1">Active (can get syllabuses)</option>
            <option value="0">Inactive (no new syllabuses)</option>
          </Select>
        </Field>
      </div>
      <FormMessage state={state} />
      <div className="flex flex-wrap justify-end gap-2 border-t border-line pt-4">
        {close ? (
          <button type="button" onClick={close} className={secondaryButtonClass}>Cancel</button>
        ) : (
          <Link href="/app/curriculum" className={secondaryButtonClass}>Cancel</Link>
        )}
        <button disabled={pending} className={buttonClass}>{pending ? "Saving…" : id ? "Save board" : "Add board"}</button>
      </div>
    </form>
  );
}
