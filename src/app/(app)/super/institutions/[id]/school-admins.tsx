"use client";

import { useActionState } from "react";
import { LoginAsButton } from "@/components/login-as-button";
import { Field, FormMessage, inputClass } from "@/components/form";
import { EmptyState, Panel, StatusPill, heroPrimary } from "@/components/kit";
import {
  ModalButton,
  useCloseOnSuccess,
  useModalClose,
} from "@/components/kit-dialog";
import { buttonClass, secondaryButtonClass } from "@/components/ui";
import { browserApi } from "@/lib/browser-api";
import { createSchoolAdmin, updateSchoolAdmin } from "@/lib/super-actions";
import type { SchoolAdmin } from "@/lib/super-api";
import { tone } from "../../format";
import { NewPasswordInput } from "@/components/new-password-input";
import {
  L,
  PHONE_HINT,
  digitsOnly,
  emailProps,
  nameProps,
  phoneProps,
} from "@/lib/input-limits";
import { Initials } from "../list-parts";
import { useOnOk } from "../../browser-kit";

const when = (iso: string | null) =>
  iso
    ? new Date(iso).toLocaleString("en-IN", {
        day: "numeric",
        month: "short",
        year: "numeric",
        hour: "numeric",
        minute: "2-digit",
        timeZone: "Asia/Kolkata",
      })
    : "never";
const small =
  "relative z-10 rounded-md px-2 py-1 text-xs font-semibold text-brand ring-1 ring-inset ring-line transition hover:bg-primary-light";

/** not in legacy: the school's Institution Admin accounts (list, add, edit, reset password, activate/deactivate). */
/** `loginAsBack`: shows "Login as" on active admins (super admins only), returning to that page. */
/** 2026-11-30: `onChanged` loads the page's data again after a save (it is read in the browser). */
export function SchoolAdmins({
  schoolId,
  admins,
  loginAsBack,
  onChanged,
}: {
  schoolId: number;
  admins: SchoolAdmin[];
  loginAsBack?: string;
  onChanged: () => void;
}) {
  const add = (cls: string) => (
    <ModalButton
      label="+ Add admin"
      title="New Institution Admin"
      description="They sign in with this email and manage the institution."
      className={cls}
    >
      <AddAdmin schoolId={schoolId} onChanged={onChanged} />
    </ModalButton>
  );
  const active = admins.filter((a) => a.status === "active").length;
  return (
    <Panel
      flush
      title="Institution Admins"
      subtitle={
        admins.length
          ? `${admins.length} ${admins.length === 1 ? "account" : "accounts"} · ${active} active`
          : "Nobody can manage this institution yet"
      }
      action={add(`${secondaryButtonClass} px-3 py-1.5`)}
    >
      {admins.length ? (
        <ul className="divide-y divide-line">
          {admins.map((a) => (
            <li key={a.id} className="flex items-start gap-3 px-5 py-4">
              <Initials name={a.name} className="size-9 text-xs" />
              <div className="min-w-0 flex-1">
                <p className="flex flex-wrap items-center justify-between gap-2">
                  <span className="truncate font-medium text-ink">
                    {a.name}
                  </span>
                  <StatusPill tone={tone(a.status)}>
                    <span className="capitalize">{a.status}</span>
                  </StatusPill>
                </p>
                <p className="truncate text-xs text-ink-2">{a.email}</p>
                {a.phone && (
                  <p className="truncate text-xs text-ink-3">{a.phone}</p>
                )}
                <p className="text-xs text-ink-3">
                  Last sign-in: {when(a.last_login_at)}
                </p>
                <div className="mt-2 flex flex-wrap items-center gap-1.5">
                  <ModalButton
                    label="Edit"
                    title={`Edit ${a.name}`}
                    className={small}
                  >
                    <EditAdmin
                      schoolId={schoolId}
                      admin={a}
                      onChanged={onChanged}
                    />
                  </ModalButton>
                  <ModalButton
                    label="Reset password"
                    title="Reset password"
                    description={`A new password for ${a.name}. Signs the admin out everywhere.`}
                    className={small}
                  >
                    <ResetPassword
                      schoolId={schoolId}
                      admin={a}
                      onChanged={onChanged}
                    />
                  </ModalButton>
                  <button
                    type="button"
                    onClick={() =>
                      void browserApi(
                        `/super/schools/${schoolId}/admins/${a.id}/toggle`,
                        { method: "POST" },
                      ).then(onChanged, () => {})
                    }
                    className={small}
                  >
                    {a.status === "active" ? "Deactivate" : "Activate"}
                  </button>
                  {loginAsBack && a.status === "active" && (
                    <LoginAsButton id={a.id} name={a.name} back={loginAsBack} />
                  )}
                </div>
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <EmptyState
          icon="🔑"
          title={<span className="text-warning">No admin accounts yet</span>}
          hint="Add one so the institution can manage its teachers, students and classes."
          action={add(heroPrimary)}
        />
      )}
    </Panel>
  );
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
      <button type="submit" disabled={pending} className={buttonClass}>
        {pending ? busy : label}
      </button>
    </div>
  );
}

function EditAdmin({
  schoolId,
  admin: a,
  onChanged,
}: {
  schoolId: number;
  admin: SchoolAdmin;
  onChanged: () => void;
}) {
  const [state, action, pending] = useActionState(
    updateSchoolAdmin.bind(null, schoolId, a.id),
    undefined,
  );
  useCloseOnSuccess(state);
  useOnOk(state, onChanged);
  const v = state?.ok ? undefined : state?.values;
  const e = state?.errors;
  return (
    <form
      action={action}
      className="space-y-4"
      key={`edit-${JSON.stringify(v)}`}
    >
      <Field label="Name" error={e?.name}>
        <input
          name="name"
          defaultValue={v?.name ?? a.name}
          {...nameProps(L.name)}
          className={inputClass}
        />
      </Field>
      <Field label="Email" error={e?.email}>
        <input
          name="email"
          {...emailProps(L.email)}
          defaultValue={v?.email ?? a.email}
          required
          className={inputClass}
        />
      </Field>
      <Field label="Phone" error={e?.phone} hint={PHONE_HINT}>
        <input
          name="phone"
          {...phoneProps()}
          onInput={digitsOnly}
          defaultValue={v?.phone ?? a.phone ?? ""}
          className={inputClass}
        />
      </Field>
      <FormMessage state={state} />
      <Actions pending={pending} label="Save" busy="Saving…" />
    </form>
  );
}

/** The update endpoint with a new password; name and email go along unchanged. */
function ResetPassword({
  schoolId,
  admin: a,
  onChanged,
}: {
  schoolId: number;
  admin: SchoolAdmin;
  onChanged: () => void;
}) {
  const [state, action, pending] = useActionState(
    updateSchoolAdmin.bind(null, schoolId, a.id),
    undefined,
  );
  useCloseOnSuccess(state);
  useOnOk(state, onChanged);
  const e = state?.errors;
  return (
    <form action={action} className="space-y-4">
      <input type="hidden" name="name" value={a.name} />
      <input type="hidden" name="email" value={a.email} />
      <Field
        label="New password"
        error={e?.password ?? e?.name ?? e?.email}
        hint="Signs the admin out everywhere."
      >
        <NewPasswordInput name="password" required className={inputClass} />
      </Field>
      <FormMessage state={state} />
      <Actions pending={pending} label="Reset password" busy="Saving…" />
    </form>
  );
}

function AddAdmin({
  schoolId,
  onChanged,
}: {
  schoolId: number;
  onChanged: () => void;
}) {
  const [state, action, pending] = useActionState(
    createSchoolAdmin.bind(null, schoolId),
    undefined,
  );
  useCloseOnSuccess(state);
  useOnOk(state, onChanged);
  const v = state?.ok ? undefined : state?.values;
  const e = state?.errors;
  return (
    <form
      action={action}
      className="space-y-4"
      key={`new-${JSON.stringify(v)}`}
    >
      <Field label="Name" error={e?.name}>
        <input
          name="name"
          defaultValue={v?.name}
          {...nameProps(L.name)}
          className={inputClass}
        />
      </Field>
      <Field
        label="Email"
        error={e?.email}
        hint="The admin signs in with this email."
      >
        <input
          name="email"
          {...emailProps(L.email)}
          defaultValue={v?.email}
          required
          className={inputClass}
        />
      </Field>
      <Field label="Phone" error={e?.phone} hint={PHONE_HINT}>
        <input
          name="phone"
          {...phoneProps()}
          onInput={digitsOnly}
          defaultValue={v?.phone}
          className={inputClass}
        />
      </Field>
      <Field label="Password" error={e?.password}>
        <NewPasswordInput name="password" required className={inputClass} />
      </Field>
      <FormMessage state={state} />
      <Actions pending={pending} label="Add Institution Admin" busy="Adding…" />
    </form>
  );
}
