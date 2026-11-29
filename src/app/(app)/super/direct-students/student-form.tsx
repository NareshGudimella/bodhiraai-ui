"use client";

import { Select } from "@/components/select";
import { syllabusLabel } from "@/lib/boards";
import { useActionState } from "react";
import { Field, FormMessage, inputClass } from "@/components/form";
import { NewPasswordInput } from "@/components/new-password-input";
import Link from "next/link";
import type { ReactNode } from "react";
import { buttonClass, secondaryButtonClass } from "@/components/ui";
import { DOB_MIN, L, PHONE_HINT, USERNAME_PATTERN, digitsOnly, dobMax, emailProps, nameProps, phoneProps } from "@/lib/input-limits";
import { createDirectStudent } from "@/lib/super-actions";

/** Add an individual student: starts the same trial as self sign-up unless a plan is chosen. */
export function DirectStudentForm({ plans, syllabi }: { plans: { key: string; name: string }[]; syllabi: { id: number; board: string; grade: string; name: string; academic_year?: string | null; term?: string | null }[] }) {
  const [state, action, pending] = useActionState(createDirectStudent, undefined);
  const e = state?.errors ?? {};
  const v = state?.values ?? {};
  return (
      <form action={action} className="space-y-6" key={JSON.stringify(state?.values ?? null)}>
        <Group title="Student" hint="Who is learning.">
          <Field label="Full name" error={e.name}><input name="name" {...nameProps(L.name)} defaultValue={v.name ?? ""} className={inputClass} /></Field>
          <Field label="Grade" error={e.grade}><input name="grade" maxLength={L.grade} defaultValue={v.grade ?? ""} className={inputClass} /></Field>
          <Field label="Gender" error={e.gender}>
            <Select name="gender" defaultValue={v.gender ?? ""} className={inputClass}>
              <option value="">—</option><option value="male">Male</option><option value="female">Female</option><option value="other">Other</option>
            </Select>
          </Field>
          <Field label="Date of birth" error={e.dob}><input name="dob" type="date" min={DOB_MIN} max={dobMax()} defaultValue={v.dob ?? ""} className={inputClass} /></Field>
        </Group>
        <Group title="Sign-in" hint="Email, phone or username, and a password.">
          <Field label="Email" error={e.email}><input name="email" {...emailProps(L.email)} autoComplete="off" defaultValue={v.email ?? ""} className={inputClass} /></Field>
          <Field label="Phone" error={e.phone} hint={PHONE_HINT}><input name="phone" {...phoneProps()} onInput={digitsOnly} autoComplete="off" defaultValue={v.phone ?? ""} className={inputClass} /></Field>
          <Field label="Username" error={e.username} hint="Blank: generated."><input name="username" maxLength={L.username} pattern={USERNAME_PATTERN} title="Letters, digits, . _ and -" autoComplete="off" defaultValue={v.username ?? ""} className={inputClass} /></Field>
          <Field label="Password" error={e.password}><NewPasswordInput name="password" required className={inputClass} /></Field>
        </Group>
        <Group title="Plan and syllabus" hint="Every plan starts as a trial; the syllabus is optional.">
          <Field label="Plan" error={e.plan_key} hint="Starts as a trial.">
            <Select name="plan_key" defaultValue={v.plan_key ?? ""} className={inputClass}>
              <option value="">Default trial</option>
              {plans.map((p) => <option key={p.key} value={p.key}>{p.name}</option>)}
            </Select>
          </Field>
          <Field label="Syllabus" error={e.syllabus_id}>
            <Select name="syllabus_id" defaultValue={v.syllabus_id ?? ""} className={inputClass}>
              <option value="">— None —</option>
              {syllabi.map((s) => <option key={s.id} value={s.id}>{syllabusLabel(s)}</option>)}
            </Select>
          </Field>
        </Group>
        <FormMessage state={state} />
        <div className="flex flex-wrap justify-end gap-2 border-t border-line pt-4">
          <Link href="/app/individual-students" className={secondaryButtonClass}>Cancel</Link>
          <button type="submit" disabled={pending} className={buttonClass}>{pending ? "Adding…" : "Add student"}</button>
        </div>
      </form>
  );
}

function Group({ title, hint, children }: { title: string; hint: string; children: ReactNode }) {
  return (
    <fieldset className="space-y-3">
      <legend className="mb-3">
        <span className="block text-sm font-semibold text-ink">{title}</span>
        <span className="block text-xs text-ink-3">{hint}</span>
      </legend>
      <div className="grid gap-4 [&>*]:min-w-0 sm:grid-cols-2">{children}</div>
    </fieldset>
  );
}
