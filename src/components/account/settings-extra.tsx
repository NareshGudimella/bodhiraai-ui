"use client";

import { useActionState, useState, useTransition } from "react";
import { Field, FormMessage, inputClass } from "@/components/form";
import { buttonClass, secondaryButtonClass } from "@/components/ui";
import { BrowserApiError, browserApi } from "@/lib/browser-api";
import type { FormState } from "@/lib/action-result";
import type { Session } from "@/lib/account-actions";

const DEVICES: Record<string, [string, string]> = {
  web: ["💻", "Web browser"],
  "web-handoff": ["💻", "Web browser"],
  api: ["📱", "Mobile app"],
  impersonation: ["🛟", "Bodhira support (Login as)"],
};
const when = (iso: string | null) =>
  iso
    ? new Intl.DateTimeFormat("en-IN", {
        day: "numeric",
        month: "short",
        year: "numeric",
        hour: "numeric",
        minute: "2-digit",
        timeZone: "Asia/Kolkata",
      }).format(new Date(iso))
    : "—";

/** not in legacy (2026-11-29): where you're signed in; sign one session or all the others out. */
export function SessionsPanel({
  sessions,
  onChanged,
}: {
  sessions: Session[];
  onChanged: () => void;
}) {
  const [pending, start] = useTransition();
  const [msg, setMsg] = useState<
    { ok?: boolean; message?: string } | undefined
  >();
  const others = sessions.filter((s) => !s.current).length;
  const [all, setAll] = useState(false);
  // The current session first, then the most recent; long lists fold after five.
  const sorted = [...sessions].sort(
    (a, b) => Number(b.current) - Number(a.current),
  );
  const shown = all ? sorted : sorted.slice(0, 5);
  // 2026-11-30: loaded in the browser (not in legacy): straight to the API, then the list loads again.
  const call = (path: string, method: string, done: string, fallback: string) =>
    start(async () => {
      try {
        await browserApi(path, { method });
        onChanged();
        setMsg({ ok: true, message: done });
      } catch (e) {
        setMsg({
          ok: false,
          message: e instanceof BrowserApiError ? e.message : fallback,
        });
      }
    });
  const revoke = (id: number) =>
    call(
      `/auth/sessions/${encodeURIComponent(String(id))}`,
      "DELETE",
      "Session signed out.",
      "Could not sign that session out.",
    );
  const signOutOthers = () =>
    call(
      "/auth/logout-others",
      "POST",
      "Signed out of every other session.",
      "Could not sign out the other sessions.",
    );
  return (
    <div className="space-y-3">
      <ul className="divide-y divide-line rounded-xl ring-1 ring-line">
        {shown.map((s) => {
          const [icon, label] = DEVICES[s.device] ?? ["🖥️", s.device];
          return (
            <li
              key={s.id}
              className="flex flex-wrap items-center gap-3 px-4 py-3"
            >
              <span
                aria-hidden
                className="grid size-9 shrink-0 place-items-center rounded-lg bg-page text-base ring-1 ring-inset ring-line"
              >
                {icon}
              </span>
              <div className="min-w-0 flex-1">
                <p className="flex items-center gap-2 text-sm font-medium text-ink">
                  {label}
                  {s.current && (
                    <span className="rounded-full bg-success/10 px-2 py-0.5 text-[11px] font-medium text-success ring-1 ring-inset ring-success/25">
                      This device
                    </span>
                  )}
                </p>
                <p className="text-xs text-ink-3">
                  Last active {when(s.last_used_at ?? s.created_at)} · signed in{" "}
                  {when(s.created_at)}
                </p>
              </div>
              {!s.current && (
                <button
                  type="button"
                  disabled={pending}
                  onClick={() => revoke(s.id)}
                  className="rounded-lg px-2.5 py-1 text-xs font-medium text-ink-2 ring-1 ring-line transition hover:bg-danger-light hover:text-danger disabled:opacity-50"
                >
                  Sign out
                </button>
              )}
            </li>
          );
        })}
      </ul>
      {sorted.length > 5 && (
        <button
          type="button"
          onClick={() => setAll(!all)}
          className="text-xs font-medium text-primary-dark hover:underline"
        >
          {all ? "Show fewer" : `Show all ${sorted.length} sessions`}
        </button>
      )}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs text-ink-3">
          {others
            ? `${others} other ${others === 1 ? "session" : "sessions"}. Sign them out if you don't recognise one.`
            : "You're signed in on this device only."}
        </p>
        {others > 0 && (
          <button
            type="button"
            disabled={pending}
            onClick={() => {
              if (
                confirm(
                  "Sign out of every other session? This device stays signed in.",
                )
              )
                signOutOthers();
            }}
            className="rounded-lg px-3 py-1.5 text-sm font-medium text-danger ring-1 ring-inset ring-danger/30 transition hover:bg-danger-light disabled:opacity-50"
          >
            Sign out other sessions
          </button>
        )}
      </div>
      {msg?.message && (
        <p
          role="status"
          className={`text-xs ${msg.ok ? "text-success" : "text-danger"}`}
        >
          {msg.message}
        </p>
      )}
    </div>
  );
}

const FIELDS = ["email", "phone", "address", "city", "state", "country"];
type School = {
  email: string | null;
  phone: string | null;
  address: string | null;
  city: string | null;
  state: string | null;
  country: string | null;
};

/** not in legacy (2026-11-29): the institution's contact details; read first, Edit to change. */
export function InstitutionContact({
  school,
  onSaved,
}: {
  school: School;
  onSaved: () => void;
}) {
  const [editing, setEditing] = useState(false);
  const [state, action, pending] = useActionState(
    async (_prev: FormState, form: FormData): Promise<FormState> => {
      const fields = Object.fromEntries(
        FIELDS.map((k) => [
          k,
          typeof form.get(k) === "string" ? (form.get(k) as string) : null,
        ]),
      );
      try {
        await browserApi("/admin/school", { method: "PATCH", body: fields });
      } catch (e) {
        return {
          ok: false,
          message:
            e instanceof BrowserApiError
              ? e.message
              : "Could not save the institution details.",
          errors: e instanceof BrowserApiError ? e.errors : undefined,
          values: Object.fromEntries(
            [...form.entries()].filter(
              ([k, v]) => typeof v === "string" && !k.startsWith("$"),
            ) as [string, string][],
          ),
        };
      }
      setEditing(false);
      onSaved();
      return { ok: true, message: "Institution details saved." };
    },
    undefined,
  );
  const e = state?.errors ?? {};
  const v = {
    ...school,
    ...(state?.ok === false ? state.values : {}),
  } as Record<string, string | null | undefined>;
  const rows: [string, keyof School, string][] = [
    ["Email", "email", "email"],
    ["Phone", "phone", "tel"],
    ["Address", "address", "text"],
    ["City", "city", "text"],
    ["State", "state", "text"],
    ["Country", "country", "text"],
  ];
  if (!editing)
    return (
      <div className="space-y-3">
        <dl className="divide-y divide-line text-sm">
          {rows.map(([label, k]) => (
            <div
              key={k}
              className="flex items-baseline justify-between gap-4 py-2 first:pt-0"
            >
              <dt className="text-ink-2">{label}</dt>
              <dd
                className={`text-right ${school[k] ? "text-ink" : "text-ink-3"}`}
              >
                {school[k] || "Not set"}
              </dd>
            </div>
          ))}
        </dl>
        <div className="flex items-center justify-between gap-2">
          {state?.ok ? (
            <p role="status" className="text-xs text-success">
              {state.message}
            </p>
          ) : (
            <span />
          )}
          <button
            type="button"
            onClick={() => setEditing(true)}
            className={secondaryButtonClass}
          >
            Edit details
          </button>
        </div>
      </div>
    );
  return (
    <form
      action={action}
      className="space-y-4"
      key={JSON.stringify(state?.values ?? null)}
    >
      <div className="grid gap-4 sm:grid-cols-2">
        {rows.map(([label, k, type]) => (
          <Field
            key={k}
            label={label}
            error={e[k]}
            hint={k === "phone" ? "10 digits" : undefined}
          >
            <input
              name={k}
              type={type}
              defaultValue={v[k] ?? ""}
              maxLength={
                k === "address"
                  ? 255
                  : k === "email"
                    ? 160
                    : k === "phone"
                      ? 10
                      : 80
              }
              inputMode={k === "phone" ? "numeric" : undefined}
              className={inputClass}
            />
          </Field>
        ))}
      </div>
      {state?.ok === false && <FormMessage state={state} />}
      <div className="flex justify-end gap-2 border-t border-line pt-4">
        <button
          type="button"
          onClick={() => setEditing(false)}
          className={secondaryButtonClass}
        >
          Cancel
        </button>
        <button disabled={pending} className={buttonClass}>
          {pending ? "Saving…" : "Save details"}
        </button>
      </div>
    </form>
  );
}
