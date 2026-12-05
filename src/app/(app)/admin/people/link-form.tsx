"use client";

import { Select } from "@/components/select";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { Field, FormMessage, inputClass } from "@/components/form";
import { useCloseOnSuccess, useModalClose } from "@/components/kit-dialog";
import { NewPasswordInput } from "@/components/new-password-input";
import { buttonClass, secondaryButtonClass } from "@/components/ui";
import { BrowserApiError, browserApi } from "@/lib/browser-api";
import { L } from "@/lib/input-limits";

type Option = {
  id: number;
  name: string;
  grade?: string | null;
  phone?: string | null;
};
type State =
  | { ok?: boolean; message?: string; errors?: Record<string, string[]> }
  | undefined; // the browser keeps what was typed, so no `values`

const pick = (form: FormData, fields: string[]) =>
  Object.fromEntries(
    fields
      .filter((f) => typeof form.get(f) === "string")
      .map((f) => [f, form.get(f)]),
  );

/**
 * 2026-11-30: these forms save straight to the API from the browser. `onSaved` reloads the page showing the
 * links; without it (a server-rendered page) the page refreshes instead. Same state shape as a form action's.
 */
function useLinkForm(
  save: (form: FormData) => Promise<string>,
  onSaved?: () => void,
) {
  const router = useRouter();
  const [state, setState] = useState<State>();
  const [pending, setPending] = useState(false);
  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setPending(true);
    try {
      setState({
        ok: true,
        message: await save(new FormData(e.currentTarget)),
      });
      if (onSaved) onSaved();
      else router.refresh();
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

/**
 * Link a parent to a student (or the reverse); opens in a ModalButton and closes once linked.
 * not in legacy (2026-11-29): for a student, "Add new parent" creates the parent account
 * and links it in one go, next to "Select existing".
 */
export function LinkForm({
  userId,
  otherKey,
  options,
  allowNew = false,
  prefill,
  onSaved,
}: {
  userId: number;
  otherKey: "student_id" | "parent_id";
  options: Option[];
  allowNew?: boolean;
  /** not in legacy (2026-12-05): the parent contact a student added; opens "Add new parent" filled in. */
  prefill?: { name: string; phone: string | null; email: string | null; relation: string | null };
  onSaved?: () => void;
}) {
  const canCreate = allowNew && otherKey === "parent_id";
  const [mode, setMode] = useState<"existing" | "new">(
    options.length && !prefill ? "existing" : "new",
  );
  if (!canCreate)
    return (
      <ExistingForm
        userId={userId}
        otherKey={otherKey}
        options={options}
        onSaved={onSaved}
      />
    );
  return (
    <div className="space-y-4">
      <div
        role="tablist"
        aria-label="How to link a parent"
        className="grid grid-cols-2 gap-1 rounded-xl bg-page p-1 ring-1 ring-line"
      >
        {(
          [
            [
              "existing",
              `Select existing${options.length ? ` (${options.length})` : ""}`,
            ],
            ["new", "Add new parent"],
          ] as const
        ).map(([k, label]) => (
          <button
            key={k}
            type="button"
            role="tab"
            aria-selected={mode === k}
            disabled={k === "existing" && !options.length}
            onClick={() => setMode(k)}
            className={`rounded-lg px-3 py-1.5 text-sm font-medium transition disabled:cursor-not-allowed disabled:opacity-50 ${mode === k ? "bg-card text-ink shadow-sm ring-1 ring-line" : "text-ink-2 hover:text-ink"}`}
          >
            {label}
          </button>
        ))}
      </div>
      {mode === "existing" ? (
        <ExistingForm
          userId={userId}
          otherKey={otherKey}
          options={options}
          onSaved={onSaved}
        />
      ) : (
        <NewParentForm studentId={userId} prefill={prefill} onSaved={onSaved} />
      )}
    </div>
  );
}

function ExistingForm({
  userId,
  otherKey,
  options,
  onSaved,
}: {
  userId: number;
  otherKey: "student_id" | "parent_id";
  options: Option[];
  onSaved?: () => void;
}) {
  const [state, action, pending] = useLinkForm(
    async (form) =>
      (
        await browserApi(`/admin/users/${userId}/links`, {
          body: pick(form, [otherKey, "relation"]),
        })
      ).message ?? "Saved.",
    onSaved,
  );
  useCloseOnSuccess(state);
  const close = useModalClose();
  const e = state?.errors ?? {};
  return (
    <form onSubmit={action} className="space-y-4">
      <Field
        label={otherKey === "student_id" ? "Student" : "Parent"}
        error={e[otherKey]}
      >
        <Select name={otherKey} required className={inputClass}>
          {options.map((o) => (
            <option key={o.id} value={o.id}>
              {o.name}
              {o.grade ? ` (Grade ${o.grade})` : ""}
              {o.phone ? ` · ${o.phone}` : ""}
            </option>
          ))}
        </Select>
      </Field>
      <Relation error={e.relation} />
      {state?.ok === false && <FormMessage state={state} />}
      <Buttons close={close} pending={pending} label="Link" busy="Linking…" />
    </form>
  );
}

function NewParentForm({
  studentId,
  prefill,
  onSaved,
}: {
  studentId: number;
  prefill?: { name: string; phone: string | null; email: string | null; relation: string | null };
  onSaved?: () => void;
}) {
  // Creates the parent account, then links it. If linking fails after the account was made, the message says so:
  // the parent exists and can be picked under "Select existing".
  const [state, action, pending] = useLinkForm(async (form) => {
    const created = await browserApi<{ id: number }>("/admin/users", {
      body: {
        ...pick(form, ["name", "email", "phone", "password"]),
        role: "parent",
      },
    });
    try {
      await browserApi(`/admin/users/${studentId}/links`, {
        body: { parent_id: created.data.id, ...pick(form, ["relation"]) },
      });
    } catch (e) {
      throw new BrowserApiError(
        `The parent account was created but not linked: ${e instanceof BrowserApiError ? e.message : "try Select existing."}`,
        0,
      );
    }
    return "Parent added and linked.";
  }, onSaved);
  useCloseOnSuccess(state);
  const close = useModalClose();
  const e = state?.errors ?? {};
  return (
    <form onSubmit={action} className="space-y-4">
      <Field label="Full name" error={e.name}>
        <input
          name="name"
          required
          autoFocus
          defaultValue={prefill?.name}
          maxLength={L.name}
          placeholder="e.g. Suresh Verma"
          className={inputClass}
        />
      </Field>
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Phone" error={e.phone}>
          <input
            name="phone"
            type="tel"
            inputMode="tel"
            maxLength={20}
            defaultValue={prefill?.phone ?? undefined}
            className={inputClass}
          />
        </Field>
        <Field label="Email" error={e.email}>
          <input
            name="email"
            type="email"
            maxLength={160}
            defaultValue={prefill?.email ?? undefined}
            className={inputClass}
          />
        </Field>
      </div>
      <Field
        label="Password"
        error={e.password}
        hint="They sign in with the phone or email and this password."
      >
        <NewPasswordInput name="password" required className={inputClass} />
      </Field>
      <Relation error={e.relation} defaultValue={prefill?.relation ?? ""} />
      {state?.ok === false && <FormMessage state={state} />}
      <Buttons
        close={close}
        pending={pending}
        label="Add and link"
        busy="Adding…"
      />
    </form>
  );
}

/** Stored lowercase, as typed before (2026-11-29: a list instead of free text). */
export const RELATIONS = [
  "mother",
  "father",
  "guardian",
  "grandmother",
  "grandfather",
  "brother",
  "sister",
  "uncle",
  "aunt",
  "other",
];

export function Relation({ error, defaultValue = "" }: { error?: string[]; defaultValue?: string }) {
  return (
    <Field
      label="Relation"
      error={error}
      hint="Optional: how they are related."
    >
      <Select name="relation" defaultValue={RELATIONS.includes(defaultValue) ? defaultValue : ""} className={inputClass}>
        <option value="">Not specified</option>
        {RELATIONS.map((r) => (
          <option key={r} value={r}>
            {r[0].toUpperCase() + r.slice(1)}
          </option>
        ))}
      </Select>
    </Field>
  );
}

function Buttons({
  close,
  pending,
  label,
  busy,
}: {
  close: (() => void) | null | undefined;
  pending: boolean;
  label: string;
  busy: string;
}) {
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
