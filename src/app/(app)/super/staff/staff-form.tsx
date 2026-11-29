"use client";

import Link from "next/link";
import { Select } from "@/components/select";
import { useActionState } from "react";
import { Field, FormMessage, inputClass } from "@/components/form";
import { NewPasswordInput } from "@/components/new-password-input";
import { buttonClass, secondaryButtonClass } from "@/components/ui";
import { L, PHONE_HINT, digitsOnly, emailProps, nameProps, phoneProps } from "@/lib/input-limits";
import { saveStaff } from "@/lib/super-actions";
import { STAFF_ROLES } from "@/lib/roles";
import type { StaffMember } from "@/lib/super-api";
import { useEditClose } from "../institutions/read-only-panel";

/** Create (id null) or edit a staff account; a blank password keeps the current one. Saving goes back to the list. */
export function StaffForm({ staff }: { staff: StaffMember | null }) {
  const [state, action, pending] = useActionState(saveStaff.bind(null, staff?.id ?? null), undefined);
  const e = state?.errors ?? {};
  const onCancel = useEditClose();
  const v = { ...staff, ...state?.values } as Record<string, string | null | undefined>;
  return (
    <form action={action} className="space-y-4" key={JSON.stringify(state?.values ?? null)}>
      <div className="grid gap-4 [&>*]:min-w-0 sm:grid-cols-2">
        <Field label="Full name" error={e.name}><input name="name" {...nameProps(L.name)} defaultValue={v.name ?? ""} className={inputClass} /></Field>
        <Field label="Role" error={e.role}>
          <Select name="role" defaultValue={v.role ?? "content_manager"} className={inputClass}>
            {STAFF_ROLES.map(([k, label]) => <option key={k} value={k}>{label}</option>)}
          </Select>
        </Field>
        <Field label="Email" error={e.email} hint="Staff sign in with this email.">
          <input name="email" {...emailProps(L.email)} required autoComplete="off" defaultValue={v.email ?? ""} className={inputClass} />
        </Field>
        <Field label="Phone" error={e.phone} hint={PHONE_HINT}>
          <input name="phone" {...phoneProps()} onInput={digitsOnly} autoComplete="off" defaultValue={v.phone ?? ""} className={inputClass} />
        </Field>
      </div>
      <Field label={staff ? "New password" : "Password"} error={e.password} hint={staff ? "Leave blank to keep." : undefined}>
        <NewPasswordInput name="password" required={!staff} className={inputClass} />
      </Field>
      <FormMessage state={state} />
      <div className="flex flex-wrap justify-end gap-2 border-t border-line pt-4">
        {onCancel ? (
          <button type="button" onClick={onCancel} className={secondaryButtonClass}>Cancel</button>
        ) : (
          <Link href="/app/staff" className={secondaryButtonClass}>Cancel</Link>
        )}
        <button type="submit" disabled={pending} className={buttonClass}>{pending ? "Saving…" : staff ? "Save changes" : "Create staff account"}</button>
      </div>
    </form>
  );
}
