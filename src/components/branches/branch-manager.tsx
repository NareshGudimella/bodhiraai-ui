"use client";

import { useActionState } from "react";
import { Field, FormMessage, inputClass } from "@/components/form";
import { EmptyState, Panel, StatusPill, heroPrimary } from "@/components/kit";
import { ModalButton, useCloseOnSuccess, useModalClose } from "@/components/kit-dialog";
import { buttonClass, secondaryButtonClass } from "@/components/ui";
import { deleteBranch, saveBranch, toggleBranch } from "@/lib/branch-actions";
import { L } from "@/lib/input-limits";
import type { Branch } from "@/lib/super-api";

const count = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;
const smallBtn = "rounded-lg px-2.5 py-1 text-xs font-medium ring-1 ring-line transition";

/**
 * not in legacy: an institution's branches within its `max_branches` cap.
 * `schoolId` null is the institution admin's own page; a number is a school
 * opened by super, accounts or sales (its Branches tab).
 */
export function BranchManager({ schoolId, max, branches }: { schoolId: number | null; max: number; branches: Branch[] }) {
  const full = branches.length >= max;
  const add = (
    <ModalButton label="+ Add branch" title="Add branch" description="A campus or centre with its own manager, teachers and classes." className={heroPrimary}>
      <BranchForm schoolId={schoolId} branch={null} />
    </ModalButton>
  );
  return (
    <Panel
      title="Branches"
      subtitle={`${branches.length} of ${max} ${max === 1 ? "branch" : "branches"} used`}
      flush
      action={full ? <span className="text-xs font-medium text-warning">Limit reached</span> : add}
    >
      <div className="border-b border-line px-5 py-3">
        <div role="progressbar" aria-label="Branches used" aria-valuenow={branches.length} aria-valuemin={0} aria-valuemax={max} className="h-1.5 w-full overflow-hidden rounded-full bg-line/70">
          <div className={`h-full rounded-full ${full ? "bg-warning" : "bg-primary-dark"}`} style={{ width: `${max > 0 ? Math.min(100, (branches.length / max) * 100) : 0}%` }} />
        </div>
      </div>
      {branches.length ? (
        <ul className="divide-y divide-line">
          {branches.map((b) => <BranchItem key={b.id} schoolId={schoolId} branch={b} />)}
        </ul>
      ) : <EmptyState icon="🏬" title="No branches yet" hint="Add the first campus or centre." action={!full && add} />}
      {full && <p className="border-t border-line px-5 py-3 text-xs text-ink-3">The branch limit is reached. Ask the Bodhira team to raise it.</p>}
    </Panel>
  );
}

function BranchItem({ schoolId, branch: b }: { schoolId: number | null; branch: Branch }) {
  const [state, remove, pending] = useActionState(() => deleteBranch(schoolId, b.id), undefined);
  const active = b.status === "active";
  return (
    <li className="flex flex-wrap items-start gap-x-4 gap-y-3 px-5 py-4">
      <span aria-hidden className="grid size-11 shrink-0 place-items-center rounded-xl bg-primary-light text-xl ring-1 ring-line">🏬</span>
      <div className="min-w-0 flex-1 basis-48">
        <p className="flex flex-wrap items-center gap-2">
          <span className="font-medium text-ink">{b.name}</span>
          {b.code && <span className="rounded-md bg-page px-1.5 py-0.5 font-mono text-[11px] text-ink-2 ring-1 ring-inset ring-line">{b.code}</span>}
          <StatusPill tone={active ? "success" : "neutral"}>{active ? "Active" : "Inactive"}</StatusPill>
        </p>
        <p className="mt-0.5 text-[13px] text-ink-2">{[b.address, b.city, b.state].filter(Boolean).join(", ") || <span className="text-ink-3">No location</span>}</p>
        <p className="mt-1.5 flex gap-3 text-xs text-ink-3">
          <span>{count(b.users_count ?? 0, "user")}</span>
          <span>{count(b.classes_count ?? 0, "class", "classes")}</span>
        </p>
        {state && !state.ok && <p role="alert" className="mt-1.5 text-xs font-medium text-danger">{state.message}</p>}
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <ModalButton label="Edit" title={`Edit ${b.name}`} description="Name, code and location." className={`${smallBtn} text-ink hover:bg-primary-light`}>
          <BranchForm schoolId={schoolId} branch={b} />
        </ModalButton>
        <form action={toggleBranch.bind(null, schoolId, b.id)}>
          <button className={`${smallBtn} text-ink-2 hover:bg-primary-light hover:text-ink`}>{active ? "Deactivate" : "Activate"}</button>
        </form>
        <form action={remove} onSubmit={(e) => { if (!confirm(`Delete ${b.name}?`)) e.preventDefault(); }}>
          <button disabled={pending} className={`${smallBtn} text-danger hover:bg-danger-light`}>Delete</button>
        </form>
      </div>
    </li>
  );
}

/** Add or edit form; lives in a ModalButton and closes once saved. */
function BranchForm({ schoolId, branch }: { schoolId: number | null; branch: Branch | null }) {
  const [state, action, pending] = useActionState(saveBranch.bind(null, schoolId, branch?.id ?? null), undefined);
  useCloseOnSuccess(state);
  const close = useModalClose();
  const e = state?.errors ?? {};
  const v = { ...branch, ...(state?.ok ? undefined : state?.values) } as Record<string, string | null | undefined>;
  return (
    <form action={action} className="space-y-4" key={`f-${JSON.stringify(state?.values ?? null)}`}>
      <Field label="Name" error={e.name}><input name="name" required autoFocus maxLength={L.name} defaultValue={v.name ?? ""} placeholder="e.g. North Campus" className={inputClass} /></Field>
      <div className="grid gap-3 sm:grid-cols-3">
        <Field label="Code" error={e.code}><input name="code" maxLength={20} defaultValue={v.code ?? ""} className={inputClass} /></Field>
        <Field label="City" error={e.city}><input name="city" maxLength={80} defaultValue={v.city ?? ""} className={inputClass} /></Field>
        <Field label="State" error={e.state}><input name="state" maxLength={80} defaultValue={v.state ?? ""} className={inputClass} /></Field>
      </div>
      <Field label="Address" error={e.address}><input name="address" maxLength={255} defaultValue={v.address ?? ""} className={inputClass} /></Field>
      {state?.ok === false && <FormMessage state={state} />}
      <div className="flex justify-end gap-2 border-t border-line pt-4">
        {close && <button type="button" onClick={close} className={secondaryButtonClass}>Cancel</button>}
        <button type="submit" disabled={pending} className={buttonClass}>{pending ? "Saving…" : branch ? "Save" : "Add branch"}</button>
      </div>
    </form>
  );
}
