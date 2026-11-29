"use client";

import { Select } from "@/components/select";
import { useActionState } from "react";
import { Field, FormMessage, inputClass } from "@/components/form";
import { useCloseOnSuccess, useModalClose } from "@/components/kit-dialog";
import { buttonClass, secondaryButtonClass } from "@/components/ui";
import { enrolStudent, linkSubject } from "@/lib/admin-actions";
import { L } from "@/lib/input-limits";

function Actions({ pending, label, busy }: { pending: boolean; label: string; busy: string }) {
  const close = useModalClose();
  return (
    <div className="flex justify-end gap-2 border-t border-line pt-4">
      {close && <button type="button" onClick={close} className={secondaryButtonClass}>Cancel</button>}
      <button disabled={pending} className={buttonClass}>{pending ? busy : label}</button>
    </div>
  );
}

/** Enrol a student (opens in a ModalButton; closes once enrolled). */
export function EnrolForm({ classId, students }: { classId: number; students: { id: number; name: string; grade: string | null }[] }) {
  const [state, action, pending] = useActionState(enrolStudent.bind(null, classId), undefined);
  useCloseOnSuccess(state);
  const e = state?.errors ?? {};
  const v = state?.ok === false ? (state.values ?? {}) : {};
  return (
    <form action={action} className="space-y-4" key={JSON.stringify(v)}>
      <Field label="Student" error={e.student_id}>
        <Select name="student_id" required defaultValue={v.student_id} className={inputClass}>
          {students.map((s) => <option key={s.id} value={s.id}>{s.name}{s.grade ? ` (Grade ${s.grade})` : ""}</option>)}
        </Select>
      </Field>
      <Field label="Roll no." error={e.roll_no} hint="Optional.">
        <input name="roll_no" maxLength={L.rollNoEnrol} defaultValue={v.roll_no} className={inputClass} />
      </Field>
      {state?.ok === false && <FormMessage state={state} />}
      <Actions pending={pending} label="Enrol" busy="Enrolling…" />
    </form>
  );
}

/** Link a subject and its teacher (opens in a ModalButton; closes once linked). */
export function LinkSubjectForm({
  classId,
  subjects,
  teachers,
}: {
  classId: number;
  subjects: { id: number; name: string }[];
  teachers: { id: number; name: string }[];
}) {
  const [state, action, pending] = useActionState(linkSubject.bind(null, classId), undefined);
  useCloseOnSuccess(state);
  const e = state?.errors ?? {};
  const v = state?.ok === false ? (state.values ?? {}) : {};
  return (
    <form action={action} className="space-y-4" key={JSON.stringify(v)}>
      <Field label="Subject" error={e.subject_id}>
        <Select name="subject_id" required defaultValue={v.subject_id} className={inputClass}>{subjects.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}</Select>
      </Field>
      <Field label="Teacher" error={e.teacher_id} hint="Optional: who teaches it in this class.">
        <Select name="teacher_id" defaultValue={v.teacher_id ?? ""} className={inputClass}><option value="">—</option>{teachers.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}</Select>
      </Field>
      {state?.ok === false && <FormMessage state={state} />}
      <Actions pending={pending} label="Link subject" busy="Linking…" />
    </form>
  );
}
