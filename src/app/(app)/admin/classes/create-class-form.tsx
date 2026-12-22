"use client";

import { Select } from "@/components/select";
import { useActionState, useState } from "react";
import { Field, FormMessage, inputClass } from "@/components/form";
import { useCloseOnSuccess, useModalClose } from "@/components/kit-dialog";
import { buttonClass, secondaryButtonClass } from "@/components/ui";
import { createClass } from "@/lib/admin-actions";
import { branchGradeList, type ClassGrades } from "@/lib/grades";
import { L } from "@/lib/input-limits";

/**
 * `defaultYear`: legacy class-form default, e.g. 2026-27. Opens in a ModalButton; success
 * redirects to the new section, where its students are uploaded.
 * not in legacy (2026-12-22): the grade is chosen from the institution's syllabus, limited
 * to the grades the chosen branch teaches; the syllabus subjects come with it.
 */
export function CreateClassForm({
  teachers,
  defaultYear,
  grades,
  branchId = null,
  defaultGrade,
}: {
  teachers: { id: number; name: string }[];
  defaultYear: string;
  grades: ClassGrades;
  /** A branch manager's own branch (they can't choose). */
  branchId?: number | null;
  defaultGrade?: string;
}) {
  const [state, action, pending] = useActionState(createClass, undefined);
  useCloseOnSuccess(state);
  const close = useModalClose();
  const e = state?.errors ?? {};
  const v = state?.values ?? {};
  const choose = branchId === null && grades.branches.length > 0;
  const [branch, setBranch] = useState<string>(
    v.branch_id ?? (branchId ? String(branchId) : ""),
  );
  const all = grades.grades.map((g) => g.grade);
  const list = branchGradeList(
    all,
    grades.branches.find((b) => String(b.id) === branch),
  );
  const info = (g: string) => grades.grades.find((x) => x.grade === g);
  const [grade, setGrade] = useState<string>(v.grade ?? defaultGrade ?? "");
  const picked = list.includes(grade) ? grade : "";
  const shown = info(defaultGrade ?? picked);
  return (
    <form action={action} className="space-y-4" key={JSON.stringify(v)}>
      {choose && (
        <Field
          label="Branch"
          error={e.branch_id}
          hint="Blank means the whole institution."
        >
          <Select
            name="branch_id"
            value={branch}
            onChange={(ev) => setBranch(ev.target.value)}
            className={inputClass}
          >
            <option value="">— Whole institution —</option>
            {grades.branches.map((b) => (
              <option key={b.id} value={b.id}>
                {b.name}
              </option>
            ))}
          </Select>
        </Field>
      )}
      <div className="grid grid-cols-2 gap-3">
        <Field label="Class (grade)" error={e.grade}>
          {defaultGrade ? (
            <>
              <input type="hidden" name="grade" value={defaultGrade} />
              <p className={`${inputClass} bg-page`}>Grade {defaultGrade}</p>
            </>
          ) : (
            <Select
              name="grade"
              required
              value={picked}
              onChange={(ev) => setGrade(ev.target.value)}
              className={inputClass}
            >
              <option value="" disabled>
                Choose a grade
              </option>
              {list.map((g) => (
                <option key={g} value={g}>
                  Grade {g}
                </option>
              ))}
            </Select>
          )}
        </Field>
        <Field label="Section" error={e.section}>
          <input
            name="section"
            required
            autoFocus={!!defaultGrade}
            maxLength={L.section}
            defaultValue={v.section}
            placeholder="e.g. A"
            className={inputClass}
          />
        </Field>
      </div>
      {shown && (
        <p className="rounded-xl bg-primary-light px-3 py-2 text-xs text-ink-2">
          {shown.subjects
            ? `${shown.subjects} subjects from ${shown.syllabus} are added automatically.`
            : "No syllabus subjects for this grade: you can link subjects after creating it."}
        </p>
      )}
      <Field label="Section teacher" error={e.class_teacher_id}>
        <Select
          name="class_teacher_id"
          defaultValue={v.class_teacher_id ?? ""}
          className={inputClass}
        >
          <option value="">— Choose later —</option>
          {teachers.map((t) => (
            <option key={t.id} value={t.id}>
              {t.name}
            </option>
          ))}
        </Select>
      </Field>
      <Field label="Academic year" error={e.academic_year} hint="e.g. 2026-27">
        <input
          name="academic_year"
          maxLength={L.academicYear}
          defaultValue={v.academic_year ?? defaultYear}
          className={inputClass}
        />
      </Field>
      <p className="text-xs text-ink-3">
        Next you&apos;ll upload this section&apos;s students.
      </p>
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
          {pending ? "Creating…" : "Create and add students"}
        </button>
      </div>
    </form>
  );
}
