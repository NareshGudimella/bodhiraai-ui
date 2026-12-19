"use client";

import { LIMIT_ROWS, limitLines, type PlanLimits } from "@/lib/plan-limits";
import Link from "next/link";
import {
  useActionState,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { Field, FormMessage, inputClass } from "@/components/form";
import { buttonClass, secondaryButtonClass } from "@/components/ui";
import { createSchool, updateSchool } from "@/lib/super-actions";
import { useEditClose } from "./read-only-panel";
import { useOnOk } from "../browser-kit";
import { SyllabusPicker } from "./syllabus-picker";
import { Select } from "@/components/select";
import { NewPasswordInput } from "@/components/new-password-input";
import { COUNTRIES, INDIA_STATES, isIndia, withCurrent } from "@/lib/geo";
import {
  DATE_MAX,
  DATE_MIN,
  FILE,
  L,
  N,
  digitsOnly,
  emailProps,
  numberProps,
  phoneProps,
} from "@/lib/input-limits";
import { checkImage } from "@/lib/shrink-image";

type Key =
  | "name"
  | "code"
  | "email"
  | "phone"
  | "city"
  | "state"
  | "country"
  | "plan"
  | "plan_expires_at"
  | "max_teachers"
  | "max_students"
  | "ai_daily_token_limit"
  | "max_branches"
  | "admin_name"
  | "admin_email"
  | "admin_phone"
  | "paid_amount"
  | "paid_days"
  | "paid_note";
type Values = Partial<Record<Key, string | number | null>>;
type SyllabusOption = {
  id: number;
  board: string;
  grade: string;
  name: string;
  academic_year?: string | null;
  term?: string | null;
};

/** Legacy super/school-form: details, plan, limits, syllabi and the logo (its colours become the school theme). */
export function SchoolForm({
  schoolId,
  direct = false,
  money = true,
  initial = {},
  plans,
  prices,
  limits,
  syllabi,
  selected = [],
  logo,
  cancelHref,
  onSaved,
}: {
  schoolId?: number;
  /**
   * Bodhira Direct: no plan or seat-limit fields (left out of the post, so the
   * API keeps them unchanged). not in legacy
   */
  direct?: boolean;
  /** False for Sales: no plan, expiry, seat caps, AI limit or max branches (not in legacy). */
  money?: boolean;
  initial?: Values;
  plans: readonly string[];
  /** Monthly ₹ per plan, from the API (absent for Sales). */
  prices?: Record<string, number>;
  /** not in legacy (2026-12-19): picking a plan fills in its limits, which can still be changed. */
  limits?: Record<string, PlanLimits>;
  syllabi: SyllabusOption[];
  selected?: number[];
  logo?: string | null;
  /** Create page: where Cancel goes (in a ReadOnlyPanel, Cancel and a save go back to the summary). */
  cancelHref?: string;
  /** 2026-11-30: loads the page's data again after an update (the page reads it in the browser). */
  onSaved?: () => void;
}) {
  const [state, action, pending] = useActionState(
    schoolId ? updateSchool.bind(null, schoolId) : createSchool,
    undefined,
  );
  const [preview, setPreview] = useState<string | null>(null);
  // Owned here, not by the keyed <form>, so a failed save keeps the ticked syllabuses.
  const [picked, setPicked] = useState(() => new Set(selected));
  const [plan, setPlan] = useState(String(initial.plan || "free"));
  // Country decides the state field: a list of Indian states and UTs, or free text. New institutions start in India.
  const [country, setCountry] = useState(
    String(initial.country ?? (schoolId ? "" : "India")),
  );
  const [withLogin, setWithLogin] = useState(true);
  // not in legacy (2026-12-19): the institution's details fill in the admin login, so they are typed once. An edited field is left alone.
  const [fill, setFill] = useState({ name: "", email: "", phone: "" });
  const [paid, setPaid] = useState<"paid" | "unpaid" | null>(null);
  // Create page (not in legacy): a step-by-step flow. Edit keeps everything on one form. Nothing is saved
  // until the last step's "Create institution"; every field stays in the form, only the visible step changes.
  type Step = "details" | "plan" | "syllabuses" | "login" | "payment";
  const steps: Step[] = [
    "details",
    ...(money && !direct ? (["plan"] as const) : []),
    ...(syllabi.length ? (["syllabuses"] as const) : []),
    ...(!schoolId && !direct ? (["login"] as const) : []),
    // not in legacy (2026-12-19): a paid plan asks whether the institution has paid.
    ...(!schoolId && !direct && money && (prices?.[plan] ?? 0) > 0
      ? (["payment"] as const)
      : []),
  ];
  const wizard = !schoolId && steps.length > 1;
  const [step, setStep] = useState<Step>("details");
  const [summary, setSummary] = useState("");
  const formRef = useRef<HTMLFormElement>(null);
  const e = state?.errors ?? {};
  const closeEdit = useEditClose();
  useOnOk(state, onSaved);
  useEffect(() => {
    if (state?.ok) closeEdit?.();
  }, [state, closeEdit]);
  const v: Values = { ...initial, ...state?.values };
  // A server error opens the step that holds the first failing field (adjusted while rendering, when a new result arrives).
  const [seen, setSeen] = useState(state);
  if (state !== seen) {
    setSeen(state);
    const keys = Object.keys(state?.errors ?? {});
    const of = (k: string): Step =>
      k.startsWith("syllabi")
        ? "syllabuses"
        : k.startsWith("admin_")
          ? "login"
          : k === "payment_due"
            ? "payment"
          : /^(plan|max_|ai_)/.test(k)
            ? "plan"
            : "details";
    if (wizard && keys.length)
      setStep(steps.find((st) => keys.some((k) => of(k) === st)) ?? "details");
  }
  const LABEL: Record<Step, string> = {
    details: "Institution details",
    plan: "Plan",
    syllabuses: "Syllabuses",
    login: "Admin login",
    payment: "Payment",
  };
  const at = steps.indexOf(step);
  const show = (k: Step) => (!wizard || step === k ? "" : "hidden");
  /** Next: the visible step's fields must be valid first (native messages). */
  const next = () => {
    const box = formRef.current?.querySelector<HTMLElement>(
      `[data-step="${step}"]`,
    );
    const bad = [
      ...(box?.querySelectorAll<HTMLInputElement>("input, select, textarea") ??
        []),
    ].find((el) => !el.checkValidity());
    if (bad) return void bad.reportValidity();
    const typed = (k: string) =>
      formRef.current
        ?.querySelector<HTMLInputElement>(`input[name="${k}"]`)
        ?.value.trim() ?? "";
    const name = typed("name");
    setFill({ name, email: typed("email"), phone: typed("phone") });
    setSummary(
      [
        name,
        money && !direct
          ? `${plan.charAt(0).toUpperCase()}${plan.slice(1)} plan`
          : "",
      ]
        .filter(Boolean)
        .join(" · "),
    );
    setStep(steps[at + 1]);
    formRef.current?.scrollIntoView({ block: "start", behavior: "smooth" });
  };
  const syllabusError = Object.entries(e).find(([k]) =>
    k.startsWith("syllabi"),
  )?.[1];
  const text = (name: Key, label: string, max: number, type = "text") => (
    <Field label={label} error={e[name]}>
      <input
        name={name}
        {...(type === "email"
          ? emailProps(max)
          : type === "tel"
            ? { ...phoneProps(), onInput: digitsOnly }
            : { type, maxLength: max })}
        autoComplete="off"
        defaultValue={v[name] ?? ""}
        required={name === "name"}
        className={inputClass}
      />
    </Field>
  );
  const num = (name: Key, label: string, max: number, fallback: number) => (
    <Field label={label} error={e[name]}>
      <input
        name={name}
        {...numberProps([0, max])}
        defaultValue={v[name] ?? fallback}
        className={inputClass}
      />
    </Field>
  );
  const shown = preview ?? logo ?? null;
  return (
    <form
      ref={formRef}
      action={action}
      onSubmit={(ev) => {
        if (
          steps.includes("payment") &&
          paid === "unpaid" &&
          !confirm(
            "Not paid yet. The institution will be created, but its admin can only open Billing to pay the plan. Everything else opens after the payment. Create it now?",
          )
        )
          ev.preventDefault();
      }}
      className="@container space-y-6"
      key={JSON.stringify(state ?? null)}
    >
      {wizard && (
        <ol
          aria-label="Steps"
          className="flex flex-wrap items-center gap-2 border-b border-line pb-5"
        >
          {steps.map((st, i) => {
            const done = i < at;
            const on = st === step;
            return (
              <li key={st} className="flex items-center gap-2">
                {i > 0 && (
                  <span
                    aria-hidden
                    className={`h-px w-8 sm:w-14 ${done || on ? "bg-brand" : "bg-line"}`}
                  />
                )}
                <button
                  type="button"
                  disabled={!done}
                  onClick={() => setStep(st)}
                  aria-current={on ? "step" : undefined}
                  className="flex items-center gap-2 rounded-lg px-1.5 py-1 text-sm enabled:hover:bg-primary-light disabled:cursor-default"
                >
                  <span
                    className={`grid size-7 place-items-center rounded-full text-xs font-semibold ring-1 ${on ? "bg-brand text-on-brand ring-brand" : done ? "bg-success text-white ring-success" : "bg-card text-ink-3 ring-line"}`}
                  >
                    {done ? "✓" : i + 1}
                  </span>
                  <span
                    className={
                      on
                        ? "font-semibold text-ink"
                        : done
                          ? "text-ink-2"
                          : "text-ink-3"
                    }
                  >
                    {LABEL[st]}
                  </span>
                </button>
              </li>
            );
          })}
          {summary && at > 0 && (
            <li className="ml-auto truncate rounded-full bg-primary-light px-3 py-1 text-xs font-medium text-ink-2 ring-1 ring-inset ring-line">
              {preview && (
                // eslint-disable-next-line @next/next/no-img-element -- a local preview
                <img src={preview} alt="" className="mr-1.5 inline size-5 rounded object-contain" />
              )}
              {summary}
            </li>
          )}
        </ol>
      )}
      {/* Edit (one form): details and plan side by side when wide. Create: one step at a time. */}
      <div
        className={`grid gap-8 [&>*]:min-w-0 ${wizard ? "" : "@5xl:grid-cols-2"}`}
      >
        <div data-step="details" className={show("details")}>
          <Section
            title="Institution"
            hint="Name and contact details shown to its admins."
          >
            {/* Logo first: it identifies the institution and its colours become the school theme. */}
            <Field
              label="Logo"
              error={e.logo}
              hint="PNG, JPG, WebP or GIF up to 5 MB. Its colours become the school's theme."
            >
              <span className="flex items-center gap-4">
                <span className="grid size-16 shrink-0 place-items-center overflow-hidden rounded-2xl bg-page ring-1 ring-line">
                  {shown ? (
                    // eslint-disable-next-line @next/next/no-img-element -- stored media or a local preview
                    <img
                      src={shown}
                      alt=""
                      className="size-full object-contain"
                    />
                  ) : (
                    <svg
                      aria-hidden
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.6"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      className="size-7 text-ink-3"
                    >
                      <rect x="3" y="3" width="18" height="18" rx="3" />
                      <circle cx="9" cy="9" r="2" />
                      <path d="m21 15-5-5L5 21" />
                    </svg>
                  )}
                </span>
                <input
                  name="logo"
                  type="file"
                  accept={FILE.logo.accept}
                  onChange={(ev) => {
                    checkImage(FILE.logo)(ev);
                    const f = ev.target.files?.[0];
                    setPreview(
                      f?.type.startsWith("image/")
                        ? URL.createObjectURL(f)
                        : null,
                    );
                  }}
                  className="block w-full text-sm text-ink-2 file:mr-3 file:cursor-pointer file:rounded-lg file:border-0 file:bg-primary-light file:px-3 file:py-2 file:text-sm file:font-medium file:text-ink file:ring-1 file:ring-inset file:ring-line hover:file:bg-primary/30"
                />
              </span>
            </Field>
            {text("name", "Institution name", L.nameLead)}
            <div className="grid gap-3 [&>*]:min-w-0 @md:grid-cols-2">
              {!schoolId && (
                <Field
                  label="Code"
                  error={e.code}
                  hint="Leave blank to generate one"
                >
                  <input
                    name="code"
                    maxLength={L.schoolCode}
                    defaultValue={v.code ?? ""}
                    className={inputClass}
                  />
                </Field>
              )}
              {text("email", "Email", L.email, "email")}
              {text("phone", "Phone", 10, "tel")}
              {text("city", "City", L.city)}
              <Field label="Country" error={e.country}>
                <Select
                  name="country"
                  value={country}
                  onChange={(ev) => setCountry(ev.target.value)}
                  className={inputClass}
                >
                  {schoolId && <option value="">Not set</option>}
                  {withCurrent(COUNTRIES, String(initial.country ?? "")).map(
                    (c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ),
                  )}
                </Select>
              </Field>
              <Field label="State" error={e.state}>
                {isIndia(country) ? (
                  <Select
                    key="in"
                    name="state"
                    defaultValue={String(v.state ?? "")}
                    className={inputClass}
                  >
                    <option value="">Select a state</option>
                    {withCurrent(INDIA_STATES, String(v.state ?? "")).map(
                      (st) => (
                        <option key={st} value={st}>
                          {st}
                        </option>
                      ),
                    )}
                  </Select>
                ) : (
                  <input
                    key="other"
                    name="state"
                    maxLength={L.city}
                    defaultValue={String(v.state ?? "")}
                    placeholder="State or region"
                    className={inputClass}
                  />
                )}
              </Field>
            </div>
          </Section>
        </div>
        {money && (
          <div data-step="plan" className={show("plan")}>
            <Section
              title={direct ? "AI allowance" : "Plan and limits"}
              hint={
                direct
                  ? "Billing is per student for Bodhira Direct."
                  : "Seats, AI tokens and branches the plan allows."
              }
            >
              {!direct && (
                <div className="space-y-4">
                  <>
                    <fieldset>
                      <legend className="mb-2 text-sm font-medium text-ink">
                        Plan
                      </legend>
                      <div className="grid gap-3 [&>*]:min-w-0 @md:grid-cols-2 @4xl:grid-cols-4">
                        {plans.map((p) => {
                          const on = plan === p;
                          const price = prices?.[p];
                          return (
                            <label
                              key={p}
                              className={`relative flex cursor-pointer flex-col rounded-xl p-4 ring-1 transition has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-primary-dark ${on ? "bg-primary-light/60 ring-2 ring-brand" : "bg-card ring-line hover:ring-primary"}`}
                            >
                              <input
                                type="radio"
                                name="plan"
                                value={p}
                                checked={on}
                                onChange={(ev) => {
                                  setPlan(p);
                                  for (const [k] of LIMIT_ROWS) {
                                    const n = limits?.[p]?.[k];
                                    const el =
                                      ev.currentTarget.form?.elements.namedItem(
                                        k,
                                      );
                                    if (n && el instanceof HTMLInputElement)
                                      el.value = String(n);
                                  }
                                }}
                                className="sr-only"
                              />
                              <span className="flex items-center justify-between">
                                <span className="font-semibold capitalize text-ink">
                                  {p}
                                </span>
                                <span
                                  aria-hidden
                                  className={`grid size-5 place-items-center rounded-full ring-1 ${on ? "bg-brand text-[10px] text-on-brand ring-brand" : "bg-card ring-line"}`}
                                >
                                  {on ? "✓" : ""}
                                </span>
                              </span>
                              <span className="mt-2 text-2xl font-semibold tracking-tight text-ink">
                                {price
                                  ? `₹${price.toLocaleString("en-IN")}`
                                  : "Free"}
                              </span>
                              <span className="text-xs text-ink-3">
                                {price ? "per month" : "no charge"}
                              </span>
                              {limitLines(limits?.[p] ?? {}).map((l) => (
                                <span key={l} className="text-xs text-ink-2">
                                  {l}
                                </span>
                              ))}
                            </label>
                          );
                        })}
                      </div>
                      {e.plan?.[0] && (
                        <p className="mt-1 text-xs text-danger">{e.plan[0]}</p>
                      )}
                    </fieldset>
                    {/* Creating: the payment step sets the end date. */}
                    <div className={schoolId ? "max-w-xs" : "hidden"}>
                      <Field
                        label="Plan expires"
                        error={e.plan_expires_at}
                        hint="Leave blank for no end date"
                      >
                        <input
                          name="plan_expires_at"
                          type="date"
                          min={DATE_MIN}
                          max={DATE_MAX}
                          defaultValue={String(v.plan_expires_at ?? "").slice(
                            0,
                            10,
                          )}
                          className={inputClass}
                        />
                      </Field>
                    </div>
                  </>
                </div>
              )}
              <div className="grid grid-cols-2 items-end gap-3 [&>*]:min-w-0 @xl:grid-cols-4 @5xl:grid-cols-2 @7xl:grid-cols-4">
                {!direct && (
                  <>
                    {num("max_teachers", "Max teachers", N.maxTeachers[1], 10)}
                    {num("max_students", "Max students", N.maxStudents[1], 500)}
                  </>
                )}
                {num(
                  "ai_daily_token_limit",
                  "AI tokens / day",
                  N.aiDailyTokens[1],
                  5000,
                )}
                {!direct && (
                  <Field
                    label="Max branches"
                    error={e.max_branches}
                    hint="1 = single location"
                  >
                    <input
                      name="max_branches"
                      {...numberProps([1, 1000])}
                      defaultValue={v.max_branches ?? 1}
                      className={inputClass}
                    />
                  </Field>
                )}
              </div>
            </Section>
          </div>
        )}
      </div>
      {!!syllabi.length && (
        <div data-step="syllabuses" className={show("syllabuses")}>
          <SyllabusPicker
            options={syllabi}
            picked={picked}
            onChange={setPicked}
            error={syllabusError?.[0]}
          />
        </div>
      )}
      {steps.includes("login") && (
        <div data-step="login" className={show("login")}>
          <Section
            title="Admin login"
            hint="Filled in from the institution's details; change anything that is different for the admin. They sign in with this email (or phone) and password."
          >
            <label className="flex items-center gap-2 text-sm text-ink">
              <input
                type="checkbox"
                checked={withLogin}
                onChange={(ev) => setWithLogin(ev.target.checked)}
                className="size-4 accent-[var(--brand)]"
              />
              Create the admin login now
            </label>
            {withLogin ? (
              <div className="grid gap-3 [&>*]:min-w-0 @md:grid-cols-2">
                <Field label="Admin name" error={e.admin_name}>
                  <input
                    name="admin_name"
                    required
                    maxLength={L.nameLead}
                    defaultValue={v.admin_name ?? fill.name}
                    autoComplete="off"
                    className={inputClass}
                  />
                </Field>
                <Field
                  label="Login email"
                  error={e.admin_email}
                  hint="Used to sign in"
                >
                  <input
                    name="admin_email"
                    required
                    {...emailProps(L.email)}
                    autoComplete="off"
                    defaultValue={v.admin_email ?? fill.email}
                    className={inputClass}
                  />
                </Field>
                <Field
                  label="Phone"
                  error={e.admin_phone}
                  hint="Optional; can also be used to sign in"
                >
                  <input
                    name="admin_phone"
                    {...phoneProps()}
                    onInput={digitsOnly}
                    autoComplete="off"
                    defaultValue={v.admin_phone ?? fill.phone}
                    className={inputClass}
                  />
                </Field>
                <Field
                  label="Password"
                  error={e.admin_password}
                  hint="Emailed to the admin with their sign-in details; they choose their own when they first sign in."
                >
                  <NewPasswordInput
                    name="admin_password"
                    required
                    autoComplete="new-password"
                    className={inputClass}
                  />
                </Field>
              </div>
            ) : (
              <p className="rounded-xl bg-primary-light/40 px-4 py-3 text-sm text-ink-2 ring-1 ring-line">
                You can add the Institution Admin later from the
                institution&apos;s page.
              </p>
            )}
          </Section>
        </div>
      )}
      {steps.includes("payment") && (
        <div data-step="payment" className={show("payment")}>
          <Section
            title="Payment"
            hint={`Has the institution paid for the ${plan} plan (₹${(prices?.[plan] ?? 0).toLocaleString("en-IN")} per month)?`}
          >
            <div className="grid gap-3 [&>*]:min-w-0 @md:grid-cols-2">
              {(
                [
                  ["paid", "Paid", "You have received the payment. The plan starts now."],
                  ["unpaid", "Not paid", "The admin signs in and pays online. Until then only Billing opens."],
                ] as const
              ).map(([value, label, hint]) => (
                <label
                  key={value}
                  className={`relative flex cursor-pointer flex-col rounded-xl p-4 ring-1 transition has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-primary-dark ${paid === value ? "bg-primary-light/60 ring-2 ring-brand" : "bg-card ring-line hover:ring-primary"}`}
                >
                  <input
                    type="radio"
                    name="payment"
                    value={value}
                    required
                    checked={paid === value}
                    onChange={() => setPaid(value)}
                    className="sr-only"
                  />
                  <span className="font-semibold text-ink">{label}</span>
                  <span className="mt-1 text-xs text-ink-3">{hint}</span>
                </label>
              ))}
            </div>
            {paid === "paid" && (
              <div className="grid gap-3 [&>*]:min-w-0 @md:grid-cols-3">
                <Field label="Amount received (₹)" hint="Including GST; goes on the invoice">
                  <input
                    key={plan}
                    name="paid_amount"
                    {...numberProps([1, 10_000_000])}
                    required
                    defaultValue={v.paid_amount ?? prices?.[plan]}
                    className={inputClass}
                  />
                </Field>
                <Field label="Days paid for" hint="30 for a month, 365 for a year">
                  <input
                    name="paid_days"
                    {...numberProps(N.daysGrant)}
                    required
                    defaultValue={v.paid_days ?? 30}
                    className={inputClass}
                  />
                </Field>
                <Field label="Reference" hint="Optional: transfer or cheque number">
                  <input
                    name="paid_note"
                    maxLength={L.note}
                    defaultValue={v.paid_note ?? ""}
                    className={inputClass}
                  />
                </Field>
              </div>
            )}
          </Section>
        </div>
      )}
      <FormMessage state={state} />
      <div className="flex flex-wrap justify-end gap-2 border-t border-line pt-4">
        {closeEdit && (
          <button
            type="button"
            onClick={closeEdit}
            className={secondaryButtonClass}
          >
            Cancel
          </button>
        )}
        {cancelHref && (
          <Link
            href={cancelHref}
            className={`${secondaryButtonClass} ${wizard ? "mr-auto" : ""}`}
          >
            Cancel
          </Link>
        )}
        {wizard && at > 0 && (
          <button
            key="back"
            type="button"
            onClick={(ev) => {
              ev.preventDefault();
              setStep(steps[at - 1]);
            }}
            className={secondaryButtonClass}
          >
            ← Back
          </button>
        )}
        {wizard && at < steps.length - 1 ? (
          // Distinct keys: React must not reuse this element as the submit button, or the browser finishes
          // the Next click as a submit (the step changes before the click's default action runs).
          <button
            key="next"
            type="button"
            onClick={(ev) => {
              ev.preventDefault();
              next();
            }}
            className={buttonClass}
          >
            Next: {LABEL[steps[at + 1]]} →
          </button>
        ) : (
          <button
            key="submit"
            type="submit"
            disabled={pending}
            className={buttonClass}
          >
            {pending
              ? "Saving…"
              : schoolId
                ? "Save changes"
                : "Create institution"}
          </button>
        )}
      </div>
    </form>
  );
}

function Section({
  title,
  hint,
  children,
}: {
  title: string;
  hint: string;
  children: ReactNode;
}) {
  return (
    <section className="space-y-3">
      <div>
        <h3 className="text-sm font-semibold text-ink">{title}</h3>
        <p className="text-xs text-ink-3">{hint}</p>
      </div>
      {children}
    </section>
  );
}
