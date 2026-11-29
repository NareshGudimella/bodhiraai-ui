"use client";

import { Select } from "@/components/select";
import { useActionState } from "react";
import { Field, FormMessage, inputClass } from "@/components/form";
import { useCloseOnSuccess, useModalClose } from "@/components/kit-dialog";
import { buttonClass, secondaryButtonClass } from "@/components/ui";
import { createClass } from "@/lib/admin-actions";
import { L } from "@/lib/input-limits";
import type { Branch } from "@/lib/super-api";

/** `defaultYear`: legacy class-form default, e.g. 2026-27 (computed on the server). Opens in a ModalButton; success redirects to the new class. */
export function CreateClassForm({ teachers, defaultYear, branches = [], defaultGrade }: { teachers: { id: number; name: string }[]; defaultYear: string; branches?: Branch[]; defaultGrade?: string }) {
  const [state, action, pending] = useActionState(createClass, undefined);
  useCloseOnSuccess(state);
  const close = useModalClose();
  const e = state?.errors ?? {};
  const v = state?.values ?? {};
  return (
    <form action={action} className="space-y-4" key={JSON.stringify(v)}>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Grade" error={e.grade}><input name="grade" required autoFocus={!defaultGrade} maxLength={L.grade} defaultValue={v.grade ?? defaultGrade} placeholder="e.g. 9" className={inputClass} /></Field>
        <Field label="Section" error={e.section}><input name="section" required autoFocus={!!defaultGrade} maxLength={L.section} defaultValue={v.section} placeholder="e.g. A" className={inputClass} /></Field>
      </div>
      <Field label="Academic year" error={e.academic_year} hint="e.g. 2026-27">
        <input name="academic_year" maxLength={L.academicYear} defaultValue={v.academic_year ?? defaultYear} className={inputClass} />
      </Field>
      <Field label="Class teacher" error={e.class_teacher_id}>
        <Select name="class_teacher_id" defaultValue={v.class_teacher_id ?? ""} className={inputClass}>
          <option value="">— Unassigned —</option>
          {teachers.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
        </Select>
      </Field>
      {!!branches.length && (
        <Field label="Branch" error={e.branch_id} hint="Blank means the whole institution.">
          <Select name="branch_id" defaultValue={v.branch_id ?? ""} className={inputClass}>
            <option value="">— Whole institution —</option>
            {branches.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
          </Select>
        </Field>
      )}
      <FormMessage state={state} />
      <div className="flex justify-end gap-2 border-t border-line pt-4">
        {close && <button type="button" onClick={close} className={secondaryButtonClass}>Cancel</button>}
        <button type="submit" disabled={pending} className={buttonClass}>{pending ? "Creating…" : "Create class"}</button>
      </div>
    </form>
  );
}
