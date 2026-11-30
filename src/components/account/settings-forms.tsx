"use client";

import { Select } from "@/components/select";
import { useActionState, useEffect, useState } from "react";
import { Field, FormMessage, inputClass } from "@/components/form";
import {
  DetailList,
  Panel,
  heroPrimary,
  heroSecondary,
} from "@/components/kit";
import { changePassword, updateProfile } from "@/lib/account-actions";
import { NewPasswordInput } from "@/components/new-password-input";
import {
  DOB_MIN,
  FILE,
  L,
  PHONE_HINT,
  currentPasswordProps,
  digitsOnly,
  dobMax,
  nameProps,
  phoneProps,
} from "@/lib/input-limits";
import { checkImage } from "@/lib/shrink-image";

type Profile = {
  name: string;
  phone: string | null;
  dob: string | null;
  gender: string | null;
  email: string | null;
  avatar: string | null;
};

const GENDERS: Record<string, string> = {
  male: "Male",
  female: "Female",
  other: "Other",
};

/** Photo (painted as a background so a photo that fails to load leaves the initial visible). */
export function AvatarBadge({
  name,
  src,
  className = "size-16 rounded-full text-2xl",
}: {
  name: string;
  src: string | null;
  className?: string;
}) {
  return (
    <span
      aria-hidden
      className={`relative grid ${className} shrink-0 place-items-center overflow-hidden bg-primary-light font-semibold text-brand ring-2 ring-card`}
    >
      {[...name][0]?.toUpperCase()}
      {src && (
        <span
          className="absolute inset-0 bg-cover bg-center"
          style={{ backgroundImage: `url(${JSON.stringify(src)})` }}
        />
      )}
    </span>
  );
}

/** not in legacy layout: the profile read-only first; Edit opens the form, a successful save closes it. */
export function ProfilePanel({
  user,
  onChanged,
}: {
  user: Profile;
  onChanged?: () => void;
}) {
  const [editing, setEditing] = useState(false);
  const [saved, setSaved] = useState<string | null>(null);
  const none = <span className="text-ink-3">Not set</span>;
  return (
    <Panel
      title="Profile"
      subtitle={
        editing
          ? "Change the fields, then save."
          : "Your name, photo and contact details."
      }
      action={
        <button
          type="button"
          onClick={() => {
            setEditing(!editing);
            setSaved(null);
          }}
          aria-expanded={editing}
          className={`${heroSecondary} py-1.5`}
        >
          {editing ? "Cancel" : "Edit"}
        </button>
      }
    >
      {editing ? (
        <ProfileForm
          user={user}
          onSaved={(m) => {
            setEditing(false);
            setSaved(m ?? "Profile updated.");
            onChanged?.();
          }}
        />
      ) : (
        <div className="space-y-5">
          {saved && (
            <p
              role="status"
              className="rounded-lg bg-success/10 px-3 py-2 text-sm text-success ring-1 ring-inset ring-success/25"
            >
              {saved}
            </p>
          )}
          <div className="flex items-center gap-4">
            <AvatarBadge name={user.name} src={user.avatar} />
            <div className="min-w-0">
              <p className="truncate font-semibold text-ink">{user.name}</p>
              <p className="truncate text-sm text-ink-3">
                {user.email ?? "No email on file"}
              </p>
            </div>
          </div>
          <DetailList
            items={[
              ["Name", user.name],
              [
                "Email",
                user.email ? (
                  <>
                    {user.email}{" "}
                    <span className="block text-xs text-ink-3">
                      Contact your school to change it
                    </span>
                  </>
                ) : (
                  none
                ),
              ],
              ["Phone", user.phone || none],
              ["Date of birth", user.dob || none],
              [
                "Gender",
                user.gender ? (
                  (GENDERS[user.gender] ?? user.gender)
                ) : (
                  <span className="text-ink-3">Prefer not to say</span>
                ),
              ],
            ]}
          />
        </div>
      )}
    </Panel>
  );
}

export function ProfileForm({
  user,
  onSaved,
}: {
  user: Profile;
  onSaved?: (message?: string) => void;
}) {
  const [state, action, pending] = useActionState(updateProfile, undefined);
  useEffect(() => {
    if (state?.ok) onSaved?.(state.message);
  }, [state, onSaved]);
  // A chosen photo previews until the next submit result arrives; after that the
  // stored photo (refreshed props) shows again.
  const [picked, setPicked] = useState<{
    url: string;
    after: typeof state;
  } | null>(null);
  const preview = picked && picked.after === state ? picked.url : null;
  const e = state?.errors ?? {};
  // After a failed submit React resets the inputs; refill from what was sent.
  const v = state?.ok === false ? (state.values ?? {}) : {};
  const value = (k: keyof Profile) => v[k] ?? user[k] ?? "";

  return (
    <form
      action={action}
      className="space-y-4"
      key={state?.ok ? "saved" : `edit-${JSON.stringify(v)}`}
    >
      <div className="flex items-center gap-4">
        <AvatarBadge name={user.name} src={preview ?? user.avatar} />
        <Field
          label="Photo"
          error={e.avatar}
          hint="JPG, PNG, GIF or WebP, up to 4 MB."
        >
          <input
            name="avatar"
            type="file"
            accept={FILE.avatar.accept}
            onChange={(ev) => {
              checkImage(FILE.avatar)(ev);
              const f = ev.target.files?.[0];
              setPicked(
                f ? { url: URL.createObjectURL(f), after: state } : null,
              );
            }}
            className="block w-full text-sm text-ink-2 file:mr-3 file:rounded-lg file:border-0 file:bg-primary-light file:px-3 file:cursor-pointer file:py-2 file:text-sm file:font-medium file:text-brand"
          />
        </Field>
      </div>
      <Field label="Name" error={e.name}>
        <input
          name="name"
          {...nameProps(L.nameLong)}
          defaultValue={value("name")}
          className={inputClass}
        />
      </Field>
      {user.email && (
        <p className="text-xs text-ink-3">
          Email: {user.email} (contact your school to change it)
        </p>
      )}
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Phone" error={e.phone} hint={PHONE_HINT}>
          <input
            name="phone"
            {...phoneProps()}
            onInput={digitsOnly}
            defaultValue={value("phone")}
            className={inputClass}
          />
        </Field>
        <Field label="Date of birth" error={e.dob}>
          <input
            name="dob"
            type="date"
            min={DOB_MIN}
            max={dobMax()}
            autoComplete="bday"
            defaultValue={value("dob")}
            className={inputClass}
          />
        </Field>
      </div>
      <Field label="Gender" error={e.gender}>
        <Select
          name="gender"
          defaultValue={value("gender")}
          className={inputClass}
        >
          <option value="">Prefer not to say</option>
          <option value="male">Male</option>
          <option value="female">Female</option>
          <option value="other">Other</option>
        </Select>
      </Field>
      <FormMessage state={state} />
      <button
        type="submit"
        disabled={pending}
        className={`${heroPrimary} disabled:opacity-60`}
      >
        {pending ? "Saving…" : "Save profile"}
      </button>
    </form>
  );
}

export function PasswordForm({ onSaved }: { onSaved?: () => void } = {}) {
  const [state, action, pending] = useActionState(changePassword, undefined);
  // Tell the panel once a change succeeds (the panel then unmounts this form).
  useEffect(() => {
    if (state?.ok) onSaved?.();
  }, [state, onSaved]);
  const e = state?.errors ?? {};
  return (
    <form action={action} className="space-y-4">
      <Field label="Current password" error={e.current_password}>
        <input
          name="current_password"
          type="password"
          {...currentPasswordProps}
          required
          className={inputClass}
        />
      </Field>
      <Field label="New password" error={e.password}>
        <NewPasswordInput name="password" required className={inputClass} />
      </Field>
      <Field label="Confirm new password" error={e.password_confirmation}>
        <input
          name="password_confirmation"
          type="password"
          maxLength={L.passwordMax}
          autoComplete="new-password"
          required
          className={inputClass}
        />
      </Field>
      <FormMessage state={state} />
      <button
        type="submit"
        disabled={pending}
        className={`${heroPrimary} disabled:opacity-60`}
      >
        {pending ? "Saving…" : "Change password"}
      </button>
    </form>
  );
}

/** not in legacy layout: password hidden until "Change password"; closes with a confirmation after a successful change. */
export function PasswordPanel() {
  const [editing, setEditing] = useState(false);
  const [done, setDone] = useState(false);
  if (editing)
    return (
      <div className="space-y-4">
        <PasswordForm
          onSaved={() => {
            setEditing(false);
            setDone(true);
          }}
        />
        <button
          type="button"
          onClick={() => setEditing(false)}
          className="text-sm font-medium text-ink-3 hover:text-ink hover:underline"
        >
          Cancel
        </button>
      </div>
    );
  return (
    <div className="flex flex-wrap items-center gap-4">
      <span
        aria-hidden
        className="grid size-11 shrink-0 place-items-center rounded-xl bg-page text-lg ring-1 ring-inset ring-line"
      >
        🔑
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-sm font-medium text-ink">Password</p>
        <p
          className={`text-xs ${done ? "font-medium text-success" : "text-ink-3"}`}
        >
          {done
            ? "Password changed. Other devices were signed out."
            : "Use at least 6 characters with upper and lower case, a digit and a symbol."}
        </p>
      </div>
      <button
        type="button"
        onClick={() => {
          setEditing(true);
          setDone(false);
        }}
        className={`${heroSecondary} py-1.5`}
      >
        Change password
      </button>
    </div>
  );
}
