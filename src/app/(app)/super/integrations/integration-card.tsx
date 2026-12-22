"use client";

import { Select } from "@/components/select";
import { RevealInput } from "@/components/reveal-input";
import { Fragment, useActionState, useState, useTransition } from "react";
import { Field, FormMessage, inputClass } from "@/components/form";
import { StatusPill } from "@/components/kit";
import { buttonClass, secondaryButtonClass } from "@/components/ui";
import type { IntegrationField, INTEGRATIONS } from "@/lib/integrations-spec";
import type { IntegrationItem, WhatsappTemplate } from "@/lib/super-api";
import { BrowserApiError, browserApi } from "@/lib/browser-api";
import { testIntegration } from "@/lib/super-actions";
import { writeForm } from "../browser-kit";
import type { FormState } from "@/lib/action-result";
import { digitsOnly, phoneProps } from "@/lib/input-limits";

type Spec = (typeof INTEGRATIONS)[keyof typeof INTEGRATIONS];

/** not in legacy (2026-12-06): a WhatsApp template's variables, category and when it is sent, from the API's registry. */
function TemplateInfo({ t }: { t: WhatsappTemplate }) {
  const n = t.variables.length;
  return (
    <>
      <span className="mt-1.5 block">
        <b className="font-semibold text-ink-2">
          {n === 0 ? "No variables" : `${n} variable${n === 1 ? "" : "s"}: `}
        </b>
        {t.variables.map((v, i) => (
          <span key={v}>
            {i > 0 && " · "}
            {`{{${i + 1}}} ${v}`}
          </span>
        ))}
      </span>
      {t.note && <span className="mt-0.5 block">{t.note}</span>}
      <span className="mt-0.5 block">
        Category: {t.category === "utility" ? "Utility" : "Authentication"} ·
        Sent: {t.when}
      </span>
    </>
  );
}

/** not in legacy (2026-12-06): why a Firebase key file is unusable, or its project and account. */
function checkKey(
  text: string,
): { error: string } | { project: string; email: string } {
  let k: Record<string, unknown> | null = null;
  try {
    k = JSON.parse(text) as Record<string, unknown> | null;
  } catch {}
  if (!k || typeof k !== "object") return { error: "This is not valid JSON." };
  if (k.type !== "service_account")
    return { error: 'The key file must have "type": "service_account".' };
  if (
    typeof k.client_email !== "string" ||
    !k.client_email ||
    typeof k.private_key !== "string" ||
    !k.private_key
  )
    return { error: "The key file needs client_email and private_key." };
  return {
    project: typeof k.project_id === "string" ? k.project_id : "",
    email: k.client_email,
  };
}

function SecretInput({
  provider,
  f,
  isSet,
  error,
  onSaved,
}: {
  provider: string;
  f: IntegrationField;
  isSet: boolean;
  error?: string[];
  onSaved: () => void;
}) {
  const [pending, start] = useTransition();
  const [result, setResult] = useState<FormState>();
  const [key, setKey] = useState<ReturnType<typeof checkKey>>();
  // Validates what is in the textarea; fills the project ID (when empty) from it.
  const inspect = (ta: HTMLTextAreaElement) => {
    const r = ta.value.trim() === "" ? undefined : checkKey(ta.value);
    ta.setCustomValidity(r && "error" in r ? r.error : "");
    setKey(r);
    const project = ta.form?.elements.namedItem("project_id");
    if (
      r &&
      "project" in r &&
      r.project &&
      project instanceof HTMLInputElement &&
      !project.value
    )
      project.value = r.project;
  };
  return (
    <div className={f.multiline ? "sm:col-span-2" : undefined}>
      <Field
        label={f.label}
        error={error}
        hint="Leave blank to keep the saved value"
      >
        {f.multiline ? (
          <>
            <textarea
              name={f.name}
              rows={6}
              spellCheck={false}
              maxLength={f.maxLength ?? 5000}
              autoComplete="off"
              onChange={(ev) => inspect(ev.target)}
              className={`${inputClass} font-mono text-xs`}
            />
            <input
              type="file"
              accept=".json,application/json"
              aria-label={`Choose the ${f.name.replace("_", " ")} .json file`}
              className="mt-2 block text-xs"
              onChange={async (ev) => {
                const file = ev.target.files?.[0];
                const ta = ev.target.form?.elements.namedItem(f.name);
                if (!file || !(ta instanceof HTMLTextAreaElement)) return;
                // Read in the browser only; the text goes to the field above, not to any upload.
                ta.value = file.size > 20_000 ? "" : await file.text();
                if (file.size > 20_000)
                  setKey({ error: "This file is too big to be a key file." });
                else inspect(ta);
              }}
            />
            {key && (
              <p
                role="status"
                className={`mt-1 text-xs ${"error" in key ? "text-danger" : "text-success"}`}
              >
                {"error" in key
                  ? key.error
                  : `Key file accepted${key.project ? ` · project ${key.project}` : ""} · ${key.email}`}
              </p>
            )}
          </>
        ) : (
          <RevealInput
            name={f.name}
            maxLength={f.maxLength ?? 500}
            autoComplete="new-password"
            className={inputClass}
          />
        )}
      </Field>
      <span className="mt-1 flex items-center gap-3 text-xs">
        <span
          className={`font-medium ${isSet ? "text-success" : "text-ink-3"}`}
        >
          {isSet ? "Saved" : "Not set"}
        </span>
        {isSet && (
          <button
            type="button"
            disabled={pending}
            className="text-danger hover:underline"
            onClick={() => {
              if (!confirm(`Clear ${f.label}?`)) return;
              start(async () => {
                try {
                  await browserApi(
                    `/super/integrations/${encodeURIComponent(provider)}/secrets/${encodeURIComponent(f.name)}`,
                    { method: "DELETE" },
                  );
                  setResult({ ok: true, message: "Cleared." });
                  onSaved();
                } catch (e) {
                  setResult({
                    ok: false,
                    message:
                      e instanceof BrowserApiError
                        ? e.message
                        : "Could not clear the value.",
                  });
                }
              });
            }}
          >
            {pending ? "Clearing…" : "Clear"}
          </button>
        )}
        {result && !result.ok && (
          <span className="text-danger">{result.message}</span>
        )}
      </span>
    </div>
  );
}

/** Saved value of a non-secret field, as shown read-only. */
function shown(
  f: IntegrationField,
  v: string | number | boolean | null | undefined,
): [string, boolean] {
  if (f.kind === "bool") return [v === true ? "On" : "Off", true];
  if (v == null || v === "") return ["Not set", false];
  if (f.kind === "select")
    return [f.options?.find(([k]) => k === v)?.[1] ?? String(v), true];
  return [String(v), true];
}

/** not in legacy layout: the provider's settings read-only first; Edit opens the form, Cancel closes it unsaved. Saves from the browser (2026-11-30); `onSaved` reloads the page's data. */
export function IntegrationCard({
  provider,
  spec,
  item,
  onSaved,
}: {
  provider: string;
  spec: Spec;
  item: IntegrationItem;
  onSaved: () => void;
}) {
  const [state, action, pending] = useActionState(
    async (_: FormState, form: FormData) => {
      const body: Record<string, unknown> = {};
      for (const f of spec.fields) {
        const v = form.get(f.name);
        if (typeof v !== "string") continue; // not rendered (other payments gateway)
        if (f.kind === "secret") {
          if (v !== "") body[f.name] = v; // empty keeps the stored secret
        } // The hidden "0" comes first, so form.get() never saw the checked "1" (a legacy-free panel bug, fixed 2026-12-06).
        else if (f.kind === "bool")
          body[f.name] = form.getAll(f.name).includes("1");
        else if (f.kind === "int")
          body[f.name] = v.trim() === "" ? null : Number(v);
        else body[f.name] = v.trim();
      }
      const r = await writeForm(
        () =>
          browserApi(`/super/integrations/${encodeURIComponent(provider)}`, {
            method: "PUT",
            body,
          }),
        form,
        "Could not save the settings.",
        "Settings saved.",
        spec.fields.filter((f) => f.kind === "secret").map((f) => f.name),
      );
      if (r.ok) onSaved();
      return r;
    },
    undefined,
  );
  const [test, testAction, testing] = useActionState(
    testIntegration.bind(null, provider),
    undefined,
  );
  const [editing, setEditing] = useState(false);
  // Back to the read-only view once a save succeeds (adjusting state while rendering, not in an effect).
  const [seen, setSeen] = useState(state);
  if (seen !== state) {
    setSeen(state);
    if (state?.ok) setEditing(false);
  }
  const e = state?.errors ?? {};
  const str = (n: string) => String(state?.values?.[n] ?? item.values[n] ?? "");
  const [gateway, setGateway] = useState(str("gateway") || "none");
  const fields = spec.fields.filter((f) => !f.gateway || f.gateway === gateway);
  const savedGateway = String(item.values.gateway ?? "none");
  const savedFields = spec.fields.filter(
    (f) => !f.gateway || f.gateway === savedGateway,
  );
  const key = JSON.stringify([item.updated_at, state?.values]);
  const renderField = (f: IntegrationField) => {
    if (f.kind === "secret")
      return (
        <SecretInput
          key={f.name}
          provider={provider}
          f={f}
          isSet={!!item.secrets[f.name]}
          error={e[f.name]}
          onSaved={onSaved}
        />
      );
    if (f.kind === "bool")
      return (
        <Field key={f.name} label={f.label} error={e[f.name]} hint={f.hint}>
          <input type="hidden" name={f.name} value="0" />
          <input
            type="checkbox"
            name={f.name}
            value="1"
            defaultChecked={
              state?.values
                ? state.values[f.name] === "1"
                : item.values[f.name] === true
            }
            className="size-4 accent-primary"
          />
        </Field>
      );
    if (f.kind === "select")
      return (
        <Field key={f.name} label={f.label} error={e[f.name]}>
          <Select
            name={f.name}
            value={gateway}
            onChange={(ev) => setGateway(ev.target.value)}
            className={inputClass}
          >
            {f.options?.map(([v, l]) => (
              <option key={v} value={v}>
                {l}
              </option>
            ))}
          </Select>
        </Field>
      );
    return (
      <Field
        key={f.name}
        label={f.required ? f.label : `${f.label} (optional)`}
        error={e[f.name]}
        hint={
          item.templates?.[f.name] ? (
            <>
              {f.hint}
              <TemplateInfo t={item.templates[f.name]} />
            </>
          ) : (
            f.hint
          )
        }
      >
        <input
          name={f.name}
          type={f.kind === "int" ? "number" : f.kind === "url" ? "url" : "text"}
          inputMode={
            f.kind === "int" ? "numeric" : f.kind === "url" ? "url" : undefined
          }
          min={f.min}
          max={f.max}
          step={f.kind === "int" ? 1 : undefined}
          maxLength={f.maxLength}
          pattern={f.pattern}
          title={
            f.pattern
              ? "Letters, digits and the characters the provider allows only"
              : undefined
          }
          placeholder={f.placeholder}
          autoComplete="off"
          defaultValue={str(f.name)}
          className={inputClass}
        />
      </Field>
    );
  };
  const cancel = () => {
    setEditing(false);
    setGateway(str("gateway") || "none");
  };

  // Required fields set, as the API's isConfigured() counts them (secrets: saved; bool: on).
  const required = savedFields.filter((f) => f.required);
  const isSet = (f: IntegrationField) =>
    f.kind === "secret"
      ? !!item.secrets[f.name]
      : f.kind === "bool"
        ? item.values[f.name] === true
        : item.values[f.name] != null && item.values[f.name] !== "";
  const done = required.filter(isSet).length;
  const docs =
    provider === "payments" && savedGateway === "stripe"
      ? (["Stripe API keys", "https://dashboard.stripe.com/apikeys"] as const)
      : spec.meta.docs;
  const openEdit = () => setEditing(true);

  return (
    <section
      id={`int-${provider}`}
      aria-labelledby={`int-${provider}-title`}
      className="scroll-mt-6 overflow-hidden rounded-2xl bg-card shadow-card ring-1 ring-line"
    >
      <header className="flex flex-wrap items-start gap-4 border-b border-line px-6 py-5">
        <span
          aria-hidden
          className={`grid size-12 shrink-0 place-items-center rounded-xl text-2xl ring-1 ring-inset ${item.configured ? "bg-success/10 ring-success/20" : "bg-page ring-line"}`}
        >
          {spec.meta.icon}
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h2
              id={`int-${provider}-title`}
              className="text-base font-semibold text-ink"
            >
              {spec.title}
            </h2>
            <StatusPill tone={item.configured ? "success" : "warning"}>
              {item.configured ? "Configured" : "Not configured"}
            </StatusPill>
          </div>
          <p className="mt-0.5 text-sm text-ink-2">{spec.blurb}</p>
          <div className="mt-2 flex flex-wrap items-center gap-1.5">
            {spec.meta.powers.map((p) => (
              <span
                key={p}
                className="rounded-md bg-page px-1.5 py-0.5 text-[11px] font-medium text-ink-2 ring-1 ring-inset ring-line"
              >
                {p}
              </span>
            ))}
          </div>
        </div>
        <div className="flex shrink-0 flex-col items-end gap-1.5">
          {editing ? (
            <button
              type="button"
              onClick={cancel}
              aria-expanded
              className={`${secondaryButtonClass} px-3 py-1.5`}
            >
              Cancel
            </button>
          ) : item.configured ? (
            <button
              type="button"
              onClick={openEdit}
              aria-expanded={false}
              className={`${secondaryButtonClass} px-3 py-1.5`}
            >
              Edit
            </button>
          ) : (
            <button
              type="button"
              onClick={openEdit}
              aria-expanded={false}
              className={`${buttonClass} px-3 py-1.5`}
            >
              Set up
            </button>
          )}
          <span className="text-[11px] text-ink-3">
            {item.updated_at
              ? `Updated ${new Date(item.updated_at).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Kolkata" })}`
              : "Never updated"}
          </span>
        </div>
      </header>

      {!item.configured && !editing && (
        <p className="flex items-start gap-2 border-b border-warning/20 bg-warning-light/50 px-6 py-2.5 text-xs text-ink-2">
          <span aria-hidden className="mt-0.5 text-warning">
            ⚠
          </span>
          <span>
            <b className="font-semibold text-ink">Until it is set up:</b>{" "}
            {spec.meta.fallback}
          </span>
        </p>
      )}

      <div className="grid gap-6 px-6 py-5 lg:grid-cols-[minmax(0,1fr)_18rem] [&>*]:min-w-0">
        <div>
          {editing ? (
            <form action={action} className="space-y-4" key={key}>
              <div className="grid gap-4 sm:grid-cols-2 [&>*]:min-w-0">
                {fields.map((f) => (
                  <Fragment key={f.name}>
                    {f.section && (
                      <h3 className="border-b border-line pb-1 pt-2 text-sm font-semibold text-ink sm:col-span-2">
                        {f.section}
                      </h3>
                    )}
                    {renderField(f)}
                  </Fragment>
                ))}
              </div>
              <FormMessage state={state} />
              <div className="flex flex-wrap items-center justify-end gap-2 border-t border-line pt-4">
                <p className="mr-auto text-xs text-ink-3">
                  Secrets are stored encrypted and never shown again.
                </p>
                <button
                  type="button"
                  onClick={cancel}
                  className={secondaryButtonClass}
                >
                  Cancel
                </button>
                <button disabled={pending} className={buttonClass}>
                  {pending ? "Saving…" : "Save"}
                </button>
              </div>
            </form>
          ) : (
            <>
              {state?.ok && (
                <div className="mb-4">
                  <FormMessage state={state} />
                </div>
              )}
              <dl className="grid gap-x-8 text-sm sm:grid-cols-2 [&>*]:min-w-0">
                {savedFields.map((f) => {
                  const secret = f.kind === "secret";
                  const [text, set] = secret
                    ? [
                        item.secrets[f.name]
                          ? f.shows && item.values[f.shows]
                            ? `Configured · ${String(item.values[f.shows])}`
                            : "Saved ••••••••"
                          : "Not set",
                        !!item.secrets[f.name],
                      ]
                    : shown(f, item.values[f.name]);
                  const missing = f.required && !isSet(f);
                  return (
                    <Fragment key={f.name}>
                      {f.section && (
                        <h3 className="border-b border-line pb-1 pt-3 text-sm font-semibold text-ink sm:col-span-2">
                          {f.section}
                        </h3>
                      )}
                      <div className="border-b border-line py-2.5">
                        <dt className="flex items-center gap-1.5 text-xs text-ink-3">
                          {f.label}
                          {missing && (
                            <span className="rounded bg-warning-light px-1 text-[10px] font-semibold text-warning">
                              Required
                            </span>
                          )}
                        </dt>
                        <dd
                          className={`mt-0.5 break-words ${set ? "text-ink" : "text-ink-3"} ${!set || secret || f.kind === "bool" ? "" : "font-mono text-[13px]"}`}
                        >
                          {secret && set ? (
                            <span className="inline-flex items-center gap-1.5 text-success">
                              <span
                                aria-hidden
                                className="size-1.5 rounded-full bg-success"
                              />
                              {text}
                            </span>
                          ) : (
                            text
                          )}
                        </dd>
                        {item.templates?.[f.name] && (
                          <div className="mt-0.5 text-xs text-ink-3">
                            <TemplateInfo t={item.templates[f.name]} />
                          </div>
                        )}
                      </div>
                    </Fragment>
                  );
                })}
              </dl>
            </>
          )}
        </div>

        <aside className="space-y-4">
          {provider === "payments" &&
            !editing &&
            required.length === 0 &&
            !item.configured && (
              <div className="rounded-xl bg-page/60 p-4 text-xs ring-1 ring-inset ring-line">
                <p className="font-semibold text-ink">Setup</p>
                <p className="mt-1 text-ink-2">
                  Choose Razorpay or Stripe under{" "}
                  <b className="font-semibold">Set up</b>; the keys it needs
                  appear once a gateway is picked.
                </p>
              </div>
            )}
          {required.length > 0 && (
            <div className="rounded-xl bg-page/60 p-4 ring-1 ring-inset ring-line">
              <p className="flex items-baseline justify-between text-xs">
                <span className="font-semibold text-ink">Setup</span>
                <span className="tabular-nums text-ink-3">
                  {done} of {required.length} required
                </span>
              </p>
              <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-primary-light">
                <div
                  className={`h-full rounded-full ${done === required.length ? "bg-success" : "bg-warning"}`}
                  style={{
                    width: `${Math.max(4, Math.round((done / required.length) * 100))}%`,
                  }}
                />
              </div>
              {docs && (
                <a
                  href={docs[1]}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-3 inline-flex items-center gap-1 text-xs font-medium text-brand hover:underline"
                >
                  Where to find these: {docs[0]} <span aria-hidden>↗</span>
                </a>
              )}
            </div>
          )}
          {spec.test && (
            <form
              action={testAction}
              className="space-y-3 rounded-xl p-4 ring-1 ring-inset ring-line"
            >
              <div>
                <p className="text-xs font-semibold text-ink">Check it works</p>
                <p className="mt-0.5 text-[11px] text-ink-3">
                  Uses the saved settings, so save first.
                </p>
              </div>
              {(provider === "sms" || provider === "whatsapp") && (
                <Field
                  label="Phone number"
                  error={test?.errors?.phone}
                  hint="10-digit mobile number"
                >
                  <input
                    name="phone"
                    {...phoneProps()}
                    onInput={digitsOnly}
                    required
                    defaultValue={test?.values?.phone}
                    className={inputClass}
                  />
                </Field>
              )}
              <FormMessage state={test} />
              <button
                disabled={testing}
                className={`${secondaryButtonClass} w-full`}
              >
                {testing ? "Testing…" : spec.test}
              </button>
            </form>
          )}
        </aside>
      </div>
    </section>
  );
}
