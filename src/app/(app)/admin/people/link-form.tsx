"use client";

import { Select } from "@/components/select";
import { useActionState, useState } from "react";
import { Field, FormMessage, inputClass } from "@/components/form";
import { useCloseOnSuccess, useModalClose } from "@/components/kit-dialog";
import { NewPasswordInput } from "@/components/new-password-input";
import { buttonClass, secondaryButtonClass } from "@/components/ui";
import { createAndLinkParent, linkUser } from "@/lib/admin-actions";
import { L } from "@/lib/input-limits";

type Option = { id: number; name: string; grade?: string | null; phone?: string | null };

/**
 * Link a parent to a student (or the reverse); opens in a ModalButton and closes once linked.
 * not in legacy (2026-11-29): for a student, "Add new parent" creates the parent account
 * and links it in one go, next to "Select existing".
 */
export function LinkForm({ userId, otherKey, options, allowNew = false }: { userId: number; otherKey: "student_id" | "parent_id"; options: Option[]; allowNew?: boolean }) {
  const canCreate = allowNew && otherKey === "parent_id";
  const [mode, setMode] = useState<"existing" | "new">(options.length ? "existing" : "new");
  if (!canCreate) return <ExistingForm userId={userId} otherKey={otherKey} options={options} />;
  return (
    <div className="space-y-4">
      <div role="tablist" aria-label="How to link a parent" className="grid grid-cols-2 gap-1 rounded-xl bg-page p-1 ring-1 ring-line">
        {([["existing", `Select existing${options.length ? ` (${options.length})` : ""}`], ["new", "Add new parent"]] as const).map(([k, label]) => (
          <button
            key={k}
            type="button"
            role="tab"
            aria-selected={mode === k}
            disabled={k === "existing" && !options.length}
            onClick={() => setMode(k)}
            className={`rounded-lg px-3 py-1.5 text-sm font-medium transition disabled:cursor-not-allowed disabled:opacity-50 ${mode === k ? "bg-card text-ink shadow-sm ring-1 ring-line" : "text-ink-2 hover:text-ink"}`}
          >
            {label}
          </button>
        ))}
      </div>
      {mode === "existing" ? <ExistingForm userId={userId} otherKey={otherKey} options={options} /> : <NewParentForm studentId={userId} />}
    </div>
  );
}

function ExistingForm({ userId, otherKey, options }: { userId: number; otherKey: "student_id" | "parent_id"; options: Option[] }) {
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
      <Relation error={e.relation} value={v.relation} />
      {state?.ok === false && <FormMessage state={state} />}
      <Buttons close={close} pending={pending} label="Link" busy="Linking…" />
    </form>
  );
}

function NewParentForm({ studentId }: { studentId: number }) {
  const [state, action, pending] = useActionState(createAndLinkParent.bind(null, studentId), undefined);
  useCloseOnSuccess(state);
  const close = useModalClose();
  const e = state?.errors ?? {};
  const v = state?.ok === false ? (state.values ?? {}) : {};
  return (
    <form action={action} className="space-y-4" key={JSON.stringify(v)}>
      <Field label="Full name" error={e.name}>
        <input name="name" required autoFocus maxLength={L.name} defaultValue={v.name} placeholder="e.g. Suresh Verma" className={inputClass} />
      </Field>
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Phone" error={e.phone}>
          <input name="phone" type="tel" inputMode="tel" maxLength={20} defaultValue={v.phone} className={inputClass} />
        </Field>
        <Field label="Email" error={e.email}>
          <input name="email" type="email" maxLength={160} defaultValue={v.email} className={inputClass} />
        </Field>
      </div>
      <Field label="Password" error={e.password} hint="They sign in with the phone or email and this password.">
        <NewPasswordInput name="password" required className={inputClass} />
      </Field>
      <Relation error={e.relation} value={v.relation} />
      {state?.ok === false && <FormMessage state={state} />}
      <Buttons close={close} pending={pending} label="Add and link" busy="Adding…" />
    </form>
  );
}

/** Stored lowercase, as typed before (2026-11-29: a list instead of free text). */
const RELATIONS = ["mother", "father", "guardian", "grandmother", "grandfather", "brother", "sister", "uncle", "aunt", "other"];

function Relation({ error, value }: { error?: string[]; value?: string }) {
  return (
    <Field label="Relation" error={error} hint="Optional: how they are related.">
      <Select name="relation" defaultValue={value ?? ""} className={inputClass}>
        <option value="">Not specified</option>
        {RELATIONS.map((r) => <option key={r} value={r}>{r[0].toUpperCase() + r.slice(1)}</option>)}
      </Select>
    </Field>
  );
}

function Buttons({ close, pending, label, busy }: { close: (() => void) | null | undefined; pending: boolean; label: string; busy: string }) {
  return (
    <div className="flex justify-end gap-2 border-t border-line pt-4">
      {close && <button type="button" onClick={close} className={secondaryButtonClass}>Cancel</button>}
      <button disabled={pending} className={buttonClass}>{pending ? busy : label}</button>
    </div>
  );
}
