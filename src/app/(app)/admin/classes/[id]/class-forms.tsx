"use client";

import { Select } from "@/components/select";
import { useState, type FormEvent } from "react";
import { Field, FormMessage, inputClass } from "@/components/form";
import { useCloseOnSuccess, useModalClose } from "@/components/kit-dialog";
import { buttonClass, secondaryButtonClass } from "@/components/ui";
import { BrowserApiError, browserApi } from "@/lib/browser-api";
import { L } from "@/lib/input-limits";

type State =
  | {
      ok?: boolean;
      message?: string;
      errors?: Record<string, string[]>;
      values?: Record<string, string>;
    }
  | undefined; // values: never set (the browser keeps what was typed)

/** 2026-11-30: these forms save straight to the API from the browser (not in legacy); `onSaved` reloads the class. Same state shape as a form action's. */
function useBrowserForm(
  path: string,
  method: string,
  fields: string[],
  onSaved: () => void,
) {
  const [state, setState] = useState<State>();
  const [pending, setPending] = useState(false);
  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    setPending(true);
    try {
      const r = await browserApi(path, {
        method,
        body: Object.fromEntries(
          fields
            .filter((f) => typeof form.get(f) === "string")
            .map((f) => [f, form.get(f)]),
        ),
      });
      setState({ ok: true, message: r.message ?? "Saved." });
      onSaved();
    } catch (err) {
      setState(
        err instanceof BrowserApiError
          ? { ok: false, message: err.message, errors: err.errors }
          : { ok: false, message: "Something went wrong. Try again." },
      );
    } finally {
      setPending(false);
    }
  };
  return [
    state,
    (e: FormEvent<HTMLFormElement>) => void submit(e),
    pending,
  ] as const;
}

function Actions({
  pending,
  label,
  busy,
}: {
  pending: boolean;
  label: string;
  busy: string;
}) {
  const close = useModalClose();
  return (
    <div className="flex justify-end gap-2 border-t border-line pt-4">
      {close && (
        <button type="button" onClick={close} className={secondaryButtonClass}>
          Cancel
        </button>
      )}
      <button disabled={pending} className={buttonClass}>
        {pending ? busy : label}
      </button>
    </div>
  );
}

/** Enrol a student (opens in a ModalButton; closes once enrolled). */
export function EnrolForm({
  classId,
  students,
  onSaved,
}: {
  classId: number;
  students: { id: number; name: string; grade: string | null }[];
  onSaved: () => void;
}) {
  const [state, action, pending] = useBrowserForm(
    `/admin/classes/${classId}/students`,
    "POST",
    ["student_id", "roll_no"],
    onSaved,
  );
  useCloseOnSuccess(state);
  const e = state?.errors ?? {};
  const v = state?.ok === false ? (state.values ?? {}) : {};
  return (
    <form onSubmit={action} className="space-y-4" key={JSON.stringify(v)}>
      <Field label="Student" error={e.student_id}>
        <Select
          name="student_id"
          required
          defaultValue={v.student_id}
          className={inputClass}
        >
          {students.map((s) => (
            <option key={s.id} value={s.id}>
              {s.name}
              {s.grade ? ` (Grade ${s.grade})` : ""}
            </option>
          ))}
        </Select>
      </Field>
      <Field label="Roll no." error={e.roll_no} hint="Optional.">
        <input
          name="roll_no"
          maxLength={L.rollNoEnrol}
          defaultValue={v.roll_no}
          className={inputClass}
        />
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
  onSaved,
}: {
  classId: number;
  subjects: { id: number; name: string }[];
  teachers: { id: number; name: string }[];
  onSaved: () => void;
}) {
  const [state, action, pending] = useBrowserForm(
    `/admin/classes/${classId}/subjects`,
    "POST",
    ["subject_id", "teacher_id"],
    onSaved,
  );
  useCloseOnSuccess(state);
  const e = state?.errors ?? {};
  const v = state?.ok === false ? (state.values ?? {}) : {};
  return (
    <form onSubmit={action} className="space-y-4" key={JSON.stringify(v)}>
      <Field label="Subject" error={e.subject_id}>
        <Select
          name="subject_id"
          required
          defaultValue={v.subject_id}
          className={inputClass}
        >
          {subjects.map((s) => (
            <option key={s.id} value={s.id}>
              {s.name}
            </option>
          ))}
        </Select>
      </Field>
      <Field
        label="Teacher"
        error={e.teacher_id}
        hint="Optional: who teaches it in this class."
      >
        <Select
          name="teacher_id"
          defaultValue={v.teacher_id ?? ""}
          className={inputClass}
        >
          <option value="">—</option>
          {teachers.map((t) => (
            <option key={t.id} value={t.id}>
              {t.name}
            </option>
          ))}
        </Select>
      </Field>
      {state?.ok === false && <FormMessage state={state} />}
      <Actions pending={pending} label="Link subject" busy="Linking…" />
    </form>
  );
}

/** not in legacy (2026-11-29): the class teacher and academic year (grade and section stay). */
export function EditClassForm({
  classId,
  teachers,
  teacherId,
  year,
  onSaved,
}: {
  classId: number;
  teachers: { id: number; name: string }[];
  teacherId: number | null;
  year: string | null;
  onSaved: () => void;
}) {
  const [state, action, pending] = useBrowserForm(
    `/admin/classes/${classId}`,
    "PATCH",
    ["class_teacher_id", "academic_year"],
    onSaved,
  );
  useCloseOnSuccess(state);
  const e = state?.errors ?? {};
  const v = state?.ok === false ? (state.values ?? {}) : {};
  return (
    <form onSubmit={action} className="space-y-4" key={JSON.stringify(v)}>
      <Field
        label="Class teacher"
        error={e.class_teacher_id}
        hint="Looks after the class: attendance and parents' first contact."
      >
        <Select
          name="class_teacher_id"
          defaultValue={
            v.class_teacher_id ?? (teacherId ? String(teacherId) : "")
          }
          className={inputClass}
        >
          <option value="">— No class teacher —</option>
          {teachers.map((t) => (
            <option key={t.id} value={t.id}>
              {t.name}
            </option>
          ))}
        </Select>
      </Field>
      <Field
        label="Academic year"
        error={e.academic_year}
        hint="For example 2026-27."
      >
        <input
          name="academic_year"
          maxLength={9}
          defaultValue={v.academic_year ?? year ?? ""}
          className={inputClass}
        />
      </Field>
      {state?.ok === false && <FormMessage state={state} />}
      <Actions pending={pending} label="Save" busy="Saving…" />
    </form>
  );
}

/** not in legacy (2026-11-29): who teaches one linked subject (linking again updates the teacher). */
export function SubjectTeacherForm({
  classId,
  subjectId,
  teachers,
  teacherId,
  onSaved,
}: {
  classId: number;
  subjectId: number;
  teachers: { id: number; name: string }[];
  teacherId: number | null;
  onSaved: () => void;
}) {
  const [state, action, pending] = useBrowserForm(
    `/admin/classes/${classId}/subjects`,
    "POST",
    ["subject_id", "teacher_id"],
    onSaved,
  );
  useCloseOnSuccess(state);
  const e = state?.errors ?? {};
  return (
    <form onSubmit={action} className="space-y-4">
      <input type="hidden" name="subject_id" value={subjectId} />
      <Field label="Teacher" error={e.teacher_id}>
        <Select
          name="teacher_id"
          defaultValue={teacherId ? String(teacherId) : ""}
          className={inputClass}
        >
          <option value="">— No teacher —</option>
          {teachers.map((t) => (
            <option key={t.id} value={t.id}>
              {t.name}
            </option>
          ))}
        </Select>
      </Field>
      {state?.ok === false && <FormMessage state={state} />}
      <Actions pending={pending} label="Save" busy="Saving…" />
    </form>
  );
}
