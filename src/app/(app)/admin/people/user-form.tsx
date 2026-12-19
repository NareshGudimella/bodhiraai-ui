"use client";

import { Select } from "@/components/select";
import Link from "next/link";
import { useActionState, useState } from "react";
import { Field, FormMessage, inputClass } from "@/components/form";
import { buttonClass, secondaryButtonClass } from "@/components/ui";
import { saveUser } from "@/lib/admin-actions";
import { CopyLink, SigninLink, sentText } from "./invite";
import type { Branch } from "@/lib/super-api";
import { NewPasswordInput } from "@/components/new-password-input";
import { DOB_MIN, L, PHONE_HINT, USERNAME_PATTERN, digitsOnly, dobMax, emailProps, nameProps, phoneProps } from "@/lib/input-limits";

export type UserValues = {
  name?: string | null;
  email?: string | null;
  phone?: string | null;
  username?: string | null;
  role?: string | null;
  gender?: string | null;
  grade?: string | null;
  dob?: string | null;
  branch_id?: number | string | null;
};

export type Seats = { teachers_used: number; teachers_max: number; students_used: number; students_max: number };

/** Legacy "Seat Usage" banner (user-form.blade.php, create mode). */
export function SeatPanel({ seats }: { seats: Seats }) {
  const rows = [
    { label: "Teachers", used: seats.teachers_used, max: seats.teachers_max },
    { label: "Students", used: seats.students_used, max: seats.students_max },
  ];
  return (
    <div className="space-y-5">
      {rows.map((r) => {
        const full = r.used >= r.max;
        const pct = r.max > 0 ? Math.round((r.used / r.max) * 100) : 100;
        return (
          <div key={r.label}>
            <div className="flex items-baseline justify-between gap-2">
              <p className="text-xs font-medium text-ink-3">{r.label} seats</p>
              <p className="text-xs tabular-nums text-ink-3">{Math.max(0, r.max - r.used)} left</p>
            </div>
            <p className={`mt-0.5 text-2xl font-semibold tabular-nums tracking-tight ${full ? "text-danger" : "text-ink"}`}>
              {r.used} <span className="text-base font-normal text-ink-3">/ {r.max}</span>
            </p>
            <div role="progressbar" aria-label={`${r.label} seats used`} aria-valuenow={Math.min(100, pct)} aria-valuemin={0} aria-valuemax={100} className="mt-2 h-2 w-full overflow-hidden rounded-full bg-line/70">
              <div className={`h-full rounded-full ${full ? "bg-danger" : pct >= 90 ? "bg-warning" : "bg-primary-dark"}`} style={{ width: `${Math.min(100, Math.max(pct, r.used ? 2 : 0))}%` }} />
            </div>
            {full && <p className="mt-1.5 text-xs font-medium text-danger">Limit reached — contact the platform admin to raise it.</p>}
          </div>
        );
      })}
    </div>
  );
}

const legend = "float-left mb-3 w-full text-xs font-semibold uppercase tracking-[0.12em] text-ink-3";

const ROLE_LABELS: Record<string, string> = { student: "Student", teacher: "Teacher", parent: "Parent", admin: "Institution Admin", branch_manager: "Branch Manager", super_admin: "Super admin" };

/**
 * Create/edit form (AdminApiController::validateUser fields). As in legacy the
 * role is chosen on create and locked on edit (a disabled select plus a hidden
 * field carrying the current role), and the username is not editable.
 */
export function UserForm({ userId, initial, branches = [], onCancel, allowed }: { userId: number | null; initial: UserValues; branches?: Branch[]; onCancel?: () => void; allowed?: string[] }) {
  const [state, action, pending] = useActionState(saveUser.bind(null, userId), undefined);
  const e = state?.errors ?? {};
  const v = { ...initial, ...(state?.values ?? {}) } as Record<string, string | number | null | undefined>;
  const [role, setRole] = useState(String(v.role ?? "student"));
  // not in legacy (2026-12-05): a new student, teacher or parent gets an invite link (recommended) unless the admin sets a password.
  const [invite, setInvite] = useState(v.invite !== "false");
  const canInvite = ["student", "teacher", "parent"].includes(role);
  const inviting = !userId && canInvite && invite;
  const [shown, setShown] = useState<typeof state>();
  // not in legacy: branches. Branch Manager needs one; teachers and students may have one (blank = whole institution).
  const all = branches.length ? ["student", "teacher", "parent", "branch_manager"] : ["student", "teacher", "parent"];
  // not in legacy (2026-11-29): a section's form offers only its roles.
  const roles = allowed ? all.filter((r) => allowed.includes(r)) : all;
  const branchable = branches.length > 0 && ["branch_manager", "teacher", "student"].includes(role);
  if (state?.invite && state !== shown)
    return (
      <div className="space-y-4" role="status">
        <p className="text-sm font-medium text-ink">{state.message}</p>
        <p className="text-sm text-ink-2">{sentText(state.invite)} The link works once and expires in 7 days.</p>
        <CopyLink url={state.invite.url} />
        {state.invite.login_url && <SigninLink url={state.invite.login_url} />}
        <div className="flex flex-wrap justify-end gap-2 border-t border-line pt-4">
          <button type="button" onClick={() => setShown(state)} className={secondaryButtonClass}>Add another</button>
          <Link href={role === "student" ? "/app/students" : role === "teacher" ? "/app/teachers" : "/app/parents"} className={buttonClass}>Back to list</Link>
        </div>
      </div>
    );
  return (
      <form action={action} className="space-y-6" key={JSON.stringify(state?.values ?? null)}>
        <fieldset className="space-y-4 [&>legend+*]:clear-both">
          <legend className={legend}>Account</legend>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Full name" error={e.name}>
            <input name="name" {...nameProps(L.name)} defaultValue={v.name ?? ""} className={inputClass} />
          </Field>
          <Field label="Role" error={e.role}>
            <Select name={userId ? undefined : "role"} value={role} onChange={(ev) => setRole(ev.target.value)} disabled={!!userId} className={inputClass}>
              {roles.map((r) => <option key={r} value={r}>{ROLE_LABELS[r]}</option>)}
              {userId && v.role && !roles.includes(String(v.role)) && (
                <option value={String(v.role)}>{ROLE_LABELS[String(v.role)] ?? v.role}</option>
              )}
            </Select>
            {userId && <input type="hidden" name="role" value={initial.role ?? ""} />}
          </Field>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Email" error={e.email}>
            <input name="email" {...emailProps(L.email)} autoComplete="off" defaultValue={v.email ?? ""} className={inputClass} />
          </Field>
          <Field label="Phone" error={e.phone} hint={PHONE_HINT}>
            <input name="phone" {...phoneProps()} onInput={digitsOnly} autoComplete="off" defaultValue={v.phone ?? ""} className={inputClass} />
          </Field>
        </div>
        </fieldset>
        <fieldset className="space-y-4 [&>legend+*]:clear-both border-t border-line pt-5">
          <legend className={legend}>Profile</legend>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Username" error={e.username} hint={userId ? "Set when the account is created." : "Blank: auto for students."}>
            <input name={userId ? undefined : "username"} maxLength={L.username} pattern={USERNAME_PATTERN} title="Letters, digits, . _ and -" autoComplete="off" defaultValue={v.username ?? ""} disabled={!!userId} className={inputClass} />
          </Field>
          {/* not in legacy (2026-11-29): grade is a student's; left out, it isn't sent, so nothing is cleared. */}
          {role === "student" && (
            <Field label="Grade" error={e.grade}>
              <input name="grade" maxLength={L.grade} defaultValue={v.grade ?? ""} className={inputClass} />
            </Field>
          )}
          <Field label="Gender" error={e.gender}>
            <Select name="gender" defaultValue={v.gender ?? ""} className={inputClass}>
              <option value="">—</option>
              <option value="male">Male</option>
              <option value="female">Female</option>
              <option value="other">Other</option>
            </Select>
          </Field>
          <Field label="Date of birth" error={e.dob}>
            <input name="dob" type="date" min={DOB_MIN} max={dobMax()} autoComplete="bday" defaultValue={v.dob ?? ""} className={inputClass} />
          </Field>
        </div>
        </fieldset>
        <fieldset className="space-y-4 [&>legend+*]:clear-both border-t border-line pt-5">
          <legend className={legend}>Access</legend>
        {!userId && canInvite && (
          <div role="radiogroup" aria-label="How they sign in first" className="space-y-2 text-sm">
            {([[true, "Send an invite (recommended)", "They get a link by email or WhatsApp to set their own password, then sign in (students also finish their profile). You can always copy the link."], [false, "Set a password instead", "You choose a temporary password. It is emailed to them if you add an email address, and they change it when they first sign in. Students still finish their profile on first sign-in."]] as const).map(([on, label, hint]) => (
              <label key={label} className="flex items-start gap-2">
                <input type="radio" name="invite" value={String(on)} checked={invite === on} onChange={() => setInvite(on)} className="mt-1" />
                <span><b className="font-medium text-ink">{label}</b><span className="block text-xs text-ink-3">{hint}</span></span>
              </label>
            ))}
          </div>
        )}
        <div className="grid gap-4 sm:grid-cols-2">
          {!inviting && (
            <Field label={userId ? "New password" : "Password"} error={e.password} hint={userId ? "Leave blank to keep." : undefined}>
              <NewPasswordInput name="password" required={!userId} className={inputClass} />
            </Field>
          )}
        {branchable && (
          <Field label="Branch" error={e.branch_id} hint={role === "branch_manager" ? "Required: the branch this manager runs." : "Optional: blank means the whole institution."}>
            <Select name="branch_id" required={role === "branch_manager"} defaultValue={v.branch_id ?? ""} className={inputClass}>
              <option value="">{role === "branch_manager" ? "— Choose a branch —" : "— Whole institution —"}</option>
              {branches.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
            </Select>
          </Field>
        )}
        </div>
        </fieldset>
        <FormMessage state={state} />
        <div className="flex flex-wrap justify-end gap-2 border-t border-line pt-4">
          {onCancel && <button type="button" onClick={onCancel} className={secondaryButtonClass}>Cancel</button>}
          <button type="submit" disabled={pending} className={buttonClass}>{pending ? "Saving…" : userId ? "Save changes" : inviting ? "Add and send invite" : "Create user"}</button>
        </div>
      </form>
  );
}
