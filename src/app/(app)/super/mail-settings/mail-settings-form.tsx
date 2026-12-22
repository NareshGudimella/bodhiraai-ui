"use client";

import { Select } from "@/components/select";
import { RevealInput } from "@/components/reveal-input";
import { useActionState, useState } from "react";
import { DetailList } from "@/components/kit";
import { Field, FormMessage, inputClass } from "@/components/form";
import { buttonClass, secondaryButtonClass } from "@/components/ui";
import type { FormState } from "@/lib/action-result";
import { browserApi } from "@/lib/browser-api";
import { sendTestMail } from "@/lib/super-actions";
import { pickForm, writeForm } from "../browser-kit";
import { L, N, emailProps, numberProps } from "@/lib/input-limits";

type Values = Partial<
  Record<
    | "mailer"
    | "host"
    | "port"
    | "encryption"
    | "username"
    | "region"
    | "access_key_id"
    | "config_set"
    | "from_address"
    | "from_name",
    string
  >
>;

const MAIL_FIELDS = [
  "mailer",
  "host",
  "port",
  "encryption",
  "username",
  "password",
  "region",
  "access_key_id",
  "secret_access_key",
  "config_set",
  "from_address",
  "from_name",
];

/** 2026-11-30: saves from the browser straight to the API (not in legacy); `onSaved` reloads the page's data. */
export function MailSettingsForm({
  initial,
  passwordSet,
  secretSet,
  onCancel,
  onSaved,
}: {
  initial: Values;
  passwordSet: boolean;
  secretSet: boolean;
  onCancel?: () => void;
  onSaved: () => void;
}) {
  const [state, action, pending] = useActionState(
    async (_: FormState, form: FormData) => {
      const r = await writeForm(
        () =>
          browserApi("/super/mail-settings", {
            method: "PUT",
            body: pickForm(form, MAIL_FIELDS),
          }),
        form,
        "Could not save the mail settings.",
        "Mail settings saved.",
        ["password"],
      );
      if (r.ok) onSaved();
      return r;
    },
    undefined,
  );
  const e = state?.errors ?? {};
  const v: Values = { ...initial, ...state?.values };
  const [mailer, setMailer] = useState(v.mailer ?? "smtp");
  return (
    <form action={action} className="space-y-4" key={JSON.stringify(v)}>
      <Field
        label="Mailer"
        error={e.mailer}
        hint="Log writes messages to the server log and sends nothing (not for production)"
      >
        <Select
          name="mailer"
          value={mailer}
          onChange={(ev) => setMailer(ev.target.value)}
          className={inputClass}
        >
          <option value="smtp">SMTP</option>
          <option value="ses">Amazon SES</option>
          <option value="log">Log (development)</option>
        </Select>
      </Field>
      {mailer === "ses" && (
        <div className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field
              label="AWS region"
              error={e.region}
              hint="Where the sending identity is verified, e.g. ap-south-1"
            >
              <input
                name="region"
                required
                maxLength={30}
                placeholder="ap-south-1"
                autoComplete="off"
                spellCheck={false}
                defaultValue={v.region}
                className={inputClass}
              />
            </Field>
            <Field
              label="Configuration set (optional)"
              error={e.config_set}
              hint="SES configuration set for event tracking"
            >
              <input
                name="config_set"
                maxLength={64}
                autoComplete="off"
                spellCheck={false}
                defaultValue={v.config_set}
                className={inputClass}
              />
            </Field>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field
              label="Access key ID (optional)"
              error={e.access_key_id}
              hint="Leave both keys empty to use the server's AWS role (needs ses:SendRawEmail)"
            >
              <input
                name="access_key_id"
                maxLength={128}
                autoComplete="off"
                spellCheck={false}
                defaultValue={v.access_key_id}
                className={inputClass}
              />
            </Field>
            <Field
              label="Secret access key (optional)"
              error={e.secret_access_key}
              hint="Leave blank to keep the saved value. Set together with the access key ID"
            >
              <RevealInput
                name="secret_access_key"
                maxLength={500}
                autoComplete="new-password"
                className={inputClass}
              />
              <span
                className={`mt-1.5 block text-xs font-medium ${secretSet ? "text-success" : "text-ink-3"}`}
              >
                Secret key: {secretSet ? "set ✓" : "not set"}
              </span>
            </Field>
          </div>
          <p className="rounded-xl bg-page px-4 py-3 text-xs text-ink-2 ring-1 ring-inset ring-line">
            Verify the sending domain in Amazon SES (DKIM), and request
            production access to leave the sandbox (until then SES only sends to
            verified recipients). The region must be the one where the identity
            is verified.
          </p>
        </div>
      )}
      {mailer === "smtp" && (
        <>
          <div className="grid gap-4 sm:grid-cols-3">
            <div className="sm:col-span-2">
              <Field label="SMTP host" error={e.host}>
                <input
                  name="host"
                  maxLength={L.emailSetting}
                  autoComplete="off"
                  spellCheck={false}
                  defaultValue={v.host}
                  className={inputClass}
                />
              </Field>
            </div>
            <Field label="Port" error={e.port}>
              <input
                name="port"
                {...numberProps(N.port)}
                defaultValue={v.port}
                className={inputClass}
              />
            </Field>
          </div>
          <Field label="Encryption" error={e.encryption}>
            <Select
              name="encryption"
              defaultValue={v.encryption ?? "none"}
              className={inputClass}
            >
              <option value="tls">TLS (STARTTLS, usually port 587)</option>
              <option value="ssl">SSL (implicit, usually port 465)</option>
              <option value="none">None</option>
            </Select>
          </Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Username" error={e.username}>
              <input
                name="username"
                maxLength={L.emailSetting}
                autoComplete="off"
                defaultValue={v.username}
                className={inputClass}
              />
            </Field>
            <Field
              label="Password"
              error={e.password}
              hint="Leave blank to keep the saved password"
            >
              <RevealInput
                name="password"
                maxLength={500}
                autoComplete="new-password"
                className={inputClass}
              />
              <span
                className={`mt-1.5 block text-xs font-medium ${passwordSet ? "text-success" : "text-ink-3"}`}
              >
                Password: {passwordSet ? "set ✓" : "not set"}
              </span>
            </Field>
          </div>
        </>
      )}
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="From address" error={e.from_address}>
          <input
            name="from_address"
            {...emailProps(L.emailSetting)}
            required
            defaultValue={v.from_address}
            className={inputClass}
          />
        </Field>
        <Field label="From name" error={e.from_name}>
          <input
            name="from_name"
            maxLength={L.name}
            defaultValue={v.from_name}
            className={inputClass}
          />
        </Field>
      </div>
      <FormMessage state={state} />
      <div className="flex justify-end gap-2 border-t border-line pt-4">
        {onCancel && (
          <button
            type="button"
            onClick={onCancel}
            className={secondaryButtonClass}
          >
            Cancel
          </button>
        )}
        <button disabled={pending} className={buttonClass}>
          {pending ? "Saving…" : "Save settings"}
        </button>
      </div>
    </form>
  );
}

export function TestMailForm() {
  const [state, action, pending] = useActionState(sendTestMail, undefined);
  return (
    <form action={action} className="space-y-3">
      <Field label="Send to" error={state?.errors?.to}>
        <input
          name="to"
          {...emailProps(L.emailSetting)}
          required
          defaultValue={state?.values?.to}
          className={inputClass}
        />
      </Field>
      <FormMessage state={state} />
      <button disabled={pending} className={buttonClass}>
        {pending ? "Sending…" : "Send test email"}
      </button>
    </form>
  );
}

const ENCRYPTION: Record<string, string> = {
  tls: "TLS (STARTTLS)",
  ssl: "SSL (implicit)",
  none: "None",
};

/** not in legacy layout: the SMTP settings read-only first; Edit opens the form, Cancel closes it unsaved. */
export function MailSettingsPanel({
  initial,
  passwordSet,
  secretSet,
  startEditing,
  onSaved,
}: {
  initial: Values;
  passwordSet: boolean;
  secretSet: boolean;
  startEditing: boolean;
  onSaved: () => void;
}) {
  const [editing, setEditing] = useState(startEditing);
  const v = initial;
  const none = (x?: string) => x || <span className="text-ink-3">Not set</span>;
  return (
    <section
      aria-labelledby="smtp-title"
      className="overflow-hidden rounded-2xl bg-card shadow-card ring-1 ring-line"
    >
      <header className="flex flex-wrap items-start justify-between gap-3 border-b border-line px-5 py-4">
        <div className="min-w-0">
          <h2 id="smtp-title" className="text-base font-semibold text-ink">
            {v.mailer === "ses" ? "Amazon SES" : "SMTP server"}
          </h2>
          <p className="mt-0.5 text-sm text-ink-2">
            {editing
              ? "Change the fields, then save."
              : "Where outgoing mail is sent from."}
          </p>
        </div>
        <button
          type="button"
          onClick={() => setEditing(!editing)}
          aria-expanded={editing}
          className={`${secondaryButtonClass} shrink-0 px-3 py-1.5`}
        >
          {editing ? "Cancel" : "Edit"}
        </button>
      </header>
      <div className="px-5 py-5">
        {editing ? (
          <MailSettingsForm
            initial={initial}
            passwordSet={passwordSet}
            secretSet={secretSet}
            onCancel={() => setEditing(false)}
            onSaved={onSaved}
          />
        ) : (
          <DetailList
            items={[
              [
                "Mailer",
                v.mailer === "log"
                  ? "Log (development)"
                  : v.mailer === "ses"
                    ? "Amazon SES"
                    : "SMTP",
              ],
              ...(v.mailer === "ses"
                ? ([
                    ["AWS region", none(v.region)],
                    [
                      "Credentials",
                      v.access_key_id ? (
                        <span className="font-mono text-[13px]">
                          {v.access_key_id}
                          {secretSet ? " · secret set" : ""}
                        </span>
                      ) : (
                        "Server's AWS role"
                      ),
                    ],
                    ["Configuration set", none(v.config_set)],
                  ] as [string, React.ReactNode][])
                : ([
                    [
                      "SMTP host",
                      v.host ? (
                        <span className="font-mono text-[13px]">{v.host}</span>
                      ) : (
                        none()
                      ),
                    ],
                    ["Port", none(v.port)],
                    [
                      "Encryption",
                      ENCRYPTION[v.encryption ?? "none"] ?? v.encryption,
                    ],
                    ["Username", none(v.username)],
                    [
                      "Password",
                      passwordSet ? (
                        <span className="inline-flex items-center gap-1.5 text-success">
                          <span
                            aria-hidden
                            className="size-1.5 rounded-full bg-success"
                          />
                          Set ••••••••
                        </span>
                      ) : (
                        <span className="text-ink-3">Not set</span>
                      ),
                    ],
                  ] as [string, React.ReactNode][])),
              ["From address", none(v.from_address)],
              ["From name", none(v.from_name)],
            ]}
          />
        )}
      </div>
    </section>
  );
}
