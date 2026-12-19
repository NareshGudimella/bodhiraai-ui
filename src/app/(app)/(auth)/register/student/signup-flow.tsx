"use client";

import Link from "next/link";
import { useEffect, useState, useTransition, type FormEvent, type ReactNode } from "react";
import { AuthAlert, AuthField, PasswordInput, Spinner } from "@/components/auth/auth-fields";
import { authButton, authInput, authLink } from "@/components/auth/auth-styles";
import { NewPasswordInput } from "@/components/new-password-input";
import { Select } from "@/components/select";
import { L, digitsOnly, emailProps, nameProps, phoneProps } from "@/lib/input-limits";
import {
  signupLoad,
  signupPlan,
  signupProfile,
  signupStart,
  signupStep,
  signupVerify,
  type Contact,
  type Result,
  type Sent,
  type SignupState,
  type SignupStep,
} from "@/lib/signup-actions";

/*
 * not in legacy (2026-12-06): the stepped sign-up. One question per screen; the server stores every finished step
 * (`signup_step`), so signing in again resumes at the first unfinished one. Back only where it can't undo a stored step.
 */

const STEPS = ["Account", "Verify", "Contact", "Password", "Profile", "Details", "Plan"];
const INDEX: Record<SignupStep | "start" | "verify", number> = { start: 0, verify: 1, contact: 2, password: 3, profile: 4, details: 5, plan: 6 };
const COOLDOWN = 60;

type Failure = Extract<Result, { ok: false }>;

const boardLabel = (board: string) => (board.startsWith("STATE_") ? `State Board · ${board.slice(6)}` : board);

/** Seconds left before a code may be sent again (the API allows one a minute). */
function useCooldown() {
  const [left, setLeft] = useState(0);
  useEffect(() => {
    if (left <= 0) return;
    const t = setTimeout(() => setLeft((n) => n - 1), 1000);
    return () => clearTimeout(t);
  }, [left]);
  return [left, () => setLeft(COOLDOWN)] as const;
}

export function SignupFlow({ initial, planKey, cycle }: { initial: SignupState | null; planKey: string; cycle: "monthly" | "yearly" }) {
  const [me, setMe] = useState<SignupState | null>(initial);
  const [pending, setPending] = useState<{ contact: Contact; sent: Sent } | null>(null);
  const [err, setErr] = useState<Failure | null>(null);
  const [busy, start] = useTransition();

  const step = me ? me.step : pending ? "verify" : "start";

  /** Reload the stored state and show its step (after a step is saved, or when the server says we are elsewhere). */
  async function reload() {
    const r = await signupLoad();
    if (r.ok) setMe(r.data);
    // A full page load, as browser-api does: finished or signed out, the page decides.
    // eslint-disable-next-line @next/next/no-location-assign-relative-destination
    else window.location.assign("/register/student");
  }

  /** Runs a call; 409 `signup_step` jumps to the stored step, anything else is shown. */
  function run<T>(call: () => Promise<Result<T>>, done: (data: T) => void | Promise<void>) {
    setErr(null);
    start(async () => {
      const r = await call();
      if (r.ok) return done(r.data);
      if (r.status === 409 && r.code === "signup_step") return reload();
      setErr(r);
    });
  }

  const props = { run, busy, err, setErr, reload };
  let body: ReactNode;
  if (step === "start") body = <StartStep {...props} onSent={(contact, sent) => setPending({ contact, sent })} />;
  else if (step === "verify" && pending)
    body = <VerifyStep {...props} {...pending} onSent={(sent) => setPending({ ...pending, sent })} onBack={() => setPending(null)} />;
  else if (me && step === "contact") body = <ContactStep {...props} me={me} />;
  else if (me && step === "password") body = <PasswordStep {...props} />;
  else if (me && step === "profile") body = <ProfileStep {...props} me={me} />;
  else if (me && step === "details") body = <DetailsStep {...props} />;
  else if (me) body = <PlanStep {...props} me={me} planKey={planKey} cycle={cycle} />;

  const n = INDEX[step];
  return (
    <div className="mt-7">
      <p className="text-xs font-bold uppercase tracking-[.1em] text-ink-3">
        Step {n + 1} of {STEPS.length} · {STEPS[n]}
      </p>
      <ol aria-hidden="true" className="mt-2 flex gap-1.5">
        {STEPS.map((s, i) => (
          <li key={s} className={`h-1.5 flex-1 rounded-full ${i <= n ? "bg-(--auth-wine)" : "bg-[rgba(42,14,19,.1)]"}`} />
        ))}
      </ol>
      <div className="mt-6 space-y-5" key={step}>
        {err && (
          <AuthAlert tone="error">
            {Object.values(err.errors ?? {})[0]?.[0] ?? err.message}
            {err.code === "already_registered" && (
              <>
                {" "}
                <Link href="/login" className={authLink}>
                  Sign in
                </Link>
              </>
            )}
          </AuthAlert>
        )}
        {body}
      </div>
    </div>
  );
}

type StepProps = {
  run: <T>(call: () => Promise<Result<T>>, done: (data: T) => void | Promise<void>) => void;
  busy: boolean;
  err: Failure | null;
  setErr: (e: Failure | null) => void;
  reload: () => Promise<void>;
};

const fieldError = (err: Failure | null, ...keys: string[]) => keys.map((k) => err?.errors?.[k]).find(Boolean);
const Heading = ({ children, hint }: { children: ReactNode; hint?: ReactNode }) => (
  <div>
    <h2 className="text-xl font-extrabold tracking-[-.02em] text-ink">{children}</h2>
    {hint && <p className="mt-1 text-[15px] text-ink-2">{hint}</p>}
  </div>
);
const Submit = ({ busy, children }: { busy: boolean; children: ReactNode }) => (
  <button type="submit" disabled={busy} className={authButton}>
    {busy && <Spinner />}
    {children}
  </button>
);
const TextButton = ({ onClick, disabled, children }: { onClick: () => void; disabled?: boolean; children: ReactNode }) => (
  <button type="button" onClick={onClick} disabled={disabled} className={`${authLink} cursor-pointer disabled:cursor-not-allowed disabled:opacity-60 disabled:no-underline`}>
    {children}
  </button>
);
const form = (fn: (f: FormData) => void) => (e: FormEvent<HTMLFormElement>) => {
  e.preventDefault();
  fn(new FormData(e.currentTarget));
};

/** The code box shared by sign-up verification and the optional contact check. */
function CodeField({ sent, err }: { sent: Sent; err: Failure | null }) {
  return (
    <AuthField
      label="Verification code"
      error={fieldError(err, "code")}
      hint={`Sent to ${sent.sent_to} by ${sent.channel === "whatsapp" ? "WhatsApp" : "email"}. It expires in ${Math.round(sent.expires_in / 60)} minutes.`}
    >
      {(c) => <input {...c} name="code" inputMode="numeric" autoComplete="one-time-code" maxLength={8} onInput={digitsOnly} required autoFocus className={authInput} />}
    </AuthField>
  );
}

/** Development only: the API returns the code instead of sending it. */
const DevCode = ({ sent }: { sent: Sent }) =>
  sent.code ? <p className="text-[13px] text-ink-3">Development code: <b>{sent.code}</b></p> : null;

function StartStep({ run, busy, err, onSent }: StepProps & { onSent: (c: Contact, s: Sent) => void }) {
  const [by, setBy] = useState<"email" | "phone">("email");
  return (
    <form
      className="space-y-5"
      onSubmit={form((f) => {
        const v = String(f.get("contact") ?? "").trim();
        const contact: Contact = by === "email" ? { email: v } : { phone: v };
        run(() => signupStart(contact), (sent) => onSent(contact, sent));
      })}
    >
      <Heading hint="We'll send a code to confirm it's you.">How should we reach you?</Heading>
      <div role="group" aria-label="Sign up with" className="grid grid-cols-2 gap-1 rounded-full bg-[rgba(42,14,19,.06)] p-1">
        {(["email", "phone"] as const).map((k) => (
          <button
            key={k}
            type="button"
            aria-pressed={by === k}
            onClick={() => setBy(k)}
            className={`min-h-10 cursor-pointer rounded-full text-sm font-semibold transition ${by === k ? "bg-white text-ink shadow-sm" : "text-ink-3"}`}
          >
            {k === "email" ? "Email" : "Phone"}
          </button>
        ))}
      </div>
      <AuthField
        key={by}
        label={by === "email" ? "Email" : "Mobile number"}
        error={fieldError(err, by)}
        hint={by === "phone" ? "10 digits. The code comes on WhatsApp." : "Already started? Enter the same email or phone to continue."}
      >
        {(c) =>
          by === "email" ? (
            <input {...c} name="contact" {...emailProps(L.email)} required autoFocus className={authInput} />
          ) : (
            <input {...c} name="contact" {...phoneProps()} onInput={digitsOnly} required autoFocus placeholder="10-digit mobile number" className={authInput} />
          )
        }
      </AuthField>
      <p className="text-[13px] leading-relaxed text-ink-3">
        By continuing you agree to the{" "}
        <a href="/terms" target="_blank" rel="noopener" className={authLink}>
          Terms of Service<span className="sr-only"> (opens in a new tab)</span>
        </a>{" "}
        and the{" "}
        <a href="/privacy" target="_blank" rel="noopener" className={authLink}>
          Privacy Policy<span className="sr-only"> (opens in a new tab)</span>
        </a>
        . Under 18? A parent or guardian must create this account with you and agree on your behalf.
      </p>
      <Submit busy={busy}>Send code →</Submit>
    </form>
  );
}

function VerifyStep({
  run,
  busy,
  err,
  reload,
  contact,
  sent,
  onSent,
  onBack,
}: StepProps & { contact: Contact; sent: Sent; onSent: (s: Sent) => void; onBack: () => void }) {
  const [left, arm] = useCooldown();
  useEffect(arm, []); // eslint-disable-line react-hooks/exhaustive-deps -- the code was just sent
  return (
    <form
      className="space-y-5"
      onSubmit={form((f) => run(() => signupVerify(contact, String(f.get("code") ?? "").trim()), reload))}
    >
      <Heading>Enter your code</Heading>
      <CodeField sent={sent} err={err} />
      <DevCode sent={sent} />
      <Submit busy={busy}>Verify →</Submit>
      <p className="flex flex-wrap justify-between gap-3 text-sm">
        <TextButton onClick={onBack}>← Change {"email" in contact ? "email" : "number"}</TextButton>
        <TextButton
          disabled={busy || left > 0}
          onClick={() =>
            run(
              () => signupStart(contact),
              (s) => (onSent(s), arm()),
            )
          }
        >
          {left > 0 ? `Resend code in ${left}s` : "Resend code"}
        </TextButton>
      </p>
    </form>
  );
}

/** Step 3: the contact step 1 didn't give. Optional; a value is only kept once its code is confirmed. */
function ContactStep({ run, busy, err, setErr, reload, me }: StepProps & { me: SignupState }) {
  const wantsEmail = me.contact_channel === "email";
  const [entered, setEntered] = useState<{ body: Contact; sent: Sent } | null>(null);
  const [left, arm] = useCooldown();
  const send = (body: Contact) =>
    run(
      () => signupStep("contact", body) as Promise<Result<Sent>>,
      (sent) => (setEntered({ body, sent }), arm()),
    );
  const skip = (
    <TextButton onClick={() => run(() => signupStep("contact/skip", {}), reload)}>Skip for now</TextButton>
  );
  if (entered)
    return (
      <form className="space-y-5" onSubmit={form((f) => run(() => signupStep("contact/verify", { code: String(f.get("code") ?? "").trim() }), reload))}>
        <Heading>Confirm your {wantsEmail ? "email" : "number"}</Heading>
        <CodeField sent={entered.sent} err={err} />
        <DevCode sent={entered.sent} />
        <Submit busy={busy}>Verify →</Submit>
        <p className="flex flex-wrap justify-between gap-3 text-sm">
          <TextButton onClick={() => (setErr(null), setEntered(null))}>← Change {wantsEmail ? "email" : "number"}</TextButton>
          <TextButton disabled={busy || left > 0} onClick={() => send(entered.body)}>
            {left > 0 ? `Resend code in ${left}s` : "Resend code"}
          </TextButton>
          {skip}
        </p>
      </form>
    );
  return (
    <form
      className="space-y-5"
      onSubmit={form((f) => {
        const v = String(f.get("contact") ?? "").trim();
        send(wantsEmail ? { email: v } : { phone: v });
      })}
    >
      <Heading hint="Optional. We'll confirm it with a code so we can reach you and your parents.">
        {wantsEmail ? "Add your email" : "Add your mobile number"}
      </Heading>
      <AuthField label={wantsEmail ? "Email (optional)" : "Mobile number (optional)"} error={fieldError(err, wantsEmail ? "email" : "phone")} hint={wantsEmail ? undefined : "10 digits. The code comes on WhatsApp."}>
        {(c) =>
          wantsEmail ? (
            <input {...c} name="contact" {...emailProps(L.email)} required autoFocus className={authInput} />
          ) : (
            <input {...c} name="contact" {...phoneProps()} onInput={digitsOnly} required autoFocus placeholder="10-digit mobile number" className={authInput} />
          )
        }
      </AuthField>
      <Submit busy={busy}>Send code →</Submit>
      <p className="text-center text-sm">{skip}</p>
    </form>
  );
}

function PasswordStep({ run, busy, err, reload }: StepProps) {
  return (
    <form
      className="space-y-5"
      onSubmit={form((f) =>
        run(() => signupStep("password", { password: String(f.get("password")), password_confirmation: String(f.get("password_confirmation")) }), reload),
      )}
    >
      <Heading hint="You'll use it to sign in.">Choose a password</Heading>
      <AuthField label="Password" error={fieldError(err, "password")}>
        {(c) => <NewPasswordInput auth {...c} name="password" required autoFocus />}
      </AuthField>
      <AuthField label="Confirm password" error={fieldError(err, "password_confirmation")}>
        {(c) => <PasswordInput {...c} name="password_confirmation" required maxLength={L.passwordMax} autoComplete="new-password" />}
      </AuthField>
      <Submit busy={busy}>Continue →</Submit>
    </form>
  );
}

function ProfileStep({ run, busy, err, reload, me }: StepProps & { me: SignupState }) {
  const groups = me.syllabi;
  const [syllabusId, setSyllabusId] = useState(me.syllabus_id ? String(me.syllabus_id) : "");
  const [board, setBoard] = useState(groups.find((g) => g.syllabi.some((s) => s.id === me.syllabus_id))?.board ?? "");
  const grades = groups.find((g) => g.board === board)?.syllabi ?? [];
  return (
    <form className="space-y-5" onSubmit={form((f) => run(() => signupProfile(f), reload))}>
      <Heading hint="This sets up the right syllabus for you.">About you</Heading>
      <AuthField label="Photo (optional)" error={fieldError(err, "avatar")}>
        {(c) => <input {...c} type="file" name="avatar" accept="image/*" className={`${authInput} py-2.5 file:mr-3 file:rounded-full file:border-0 file:bg-[rgba(42,14,19,.07)] file:px-3 file:py-1 file:text-sm file:font-semibold`} />}
      </AuthField>
      <AuthField label="Full name" error={fieldError(err, "name")}>
        {(c) => <input {...c} name="name" defaultValue={me.name ?? ""} {...nameProps(L.name)} autoFocus className={authInput} />}
      </AuthField>
      <AuthField label="Board" error={fieldError(err, "board")}>
        {(c) => (
          <Select
            {...c}
            value={board}
            onChange={(e) => (setBoard(e.target.value), setSyllabusId(""))}
            required
            className={`${authInput} auth-select`}
          >
            <option value="">— Select your board —</option>
            {groups.map((g) => (
              <option key={g.board} value={g.board}>
                {g.board_name ?? boardLabel(g.board)}
              </option>
            ))}
          </Select>
        )}
      </AuthField>
      <AuthField label="Grade" error={fieldError(err, "syllabus_id")}>
        {(c) => (
          <Select
            key={board}
            {...c}
            name="syllabus_id"
            value={syllabusId}
            onChange={(e) => setSyllabusId(e.target.value)}
            required
            disabled={!board}
            className={`${authInput} auth-select`}
          >
            <option value="">— Select your grade —</option>
            {grades.map((s) => (
              <option key={s.id} value={s.id}>
                {[s.name, ...[s.academic_year, s.term].filter((x) => x && !s.name.includes(x))].join(" · ")}
              </option>
            ))}
          </Select>
        )}
      </AuthField>
      <Submit busy={busy}>Continue →</Submit>
    </form>
  );
}

function DetailsStep({ run, busy, err, reload }: StepProps) {
  // API gap: `{}` (skip) makes the API's update fail with "No values to set", so an empty save sends `dob: null` (same effect).
  const save = (body: Record<string, string | null>) => run(() => signupStep("details", Object.keys(body).length ? body : { dob: null }), reload);
  return (
    <form
      className="space-y-5"
      onSubmit={form((f) => {
        const body: Record<string, string | null> = {};
        for (const k of ["dob", "gender"]) if (f.get(k)) body[k] = String(f.get(k));
        save(body);
      })}
    >
      <Heading hint="Optional. You can skip this.">A little more about you</Heading>
      <AuthField label="Date of birth" error={fieldError(err, "dob")}>
        {(c) => <input {...c} type="date" name="dob" max={new Date().toISOString().slice(0, 10)} autoComplete="bday" className={authInput} />}
      </AuthField>
      <AuthField label="Gender" error={fieldError(err, "gender")}>
        {(c) => (
          <Select {...c} name="gender" defaultValue="" className={`${authInput} auth-select`}>
            <option value="">— Prefer not to say —</option>
            <option value="male">Male</option>
            <option value="female">Female</option>
            <option value="other">Other</option>
          </Select>
        )}
      </AuthField>
      <Submit busy={busy}>Continue →</Submit>
      <p className="text-center text-sm">
        <TextButton onClick={() => save({})}>Skip for now</TextButton>
      </p>
    </form>
  );
}

function PlanStep({ run, busy, me, planKey, cycle: initialCycle }: StepProps & { me: SignupState; planKey: string; cycle: "monthly" | "yearly" }) {
  // Direct payment (the PMS switch): no free trial on offer, so a plan is always picked.
  const direct = me.signup_mode === "direct" && me.plans.length > 0;
  // "" = the free trial; ?plan= from the pricing page preselects a plan.
  const [pick, setPick] = useState(me.plans.some((p) => p.key === planKey) ? planKey : direct ? me.plans[0].key : "");
  const [cycle, setCycle] = useState(initialCycle);
  const trial = Math.max(0, ...me.plans.map((p) => p.trial_days));
  const rupees = (n: number) => `₹${n.toLocaleString("en-US")}`;
  const card = (selected: boolean) =>
    `block w-full cursor-pointer rounded-2xl border p-4 text-left transition ${selected ? "border-(--auth-wine) bg-[rgba(92,26,38,.05)] ring-2 ring-(--auth-wine)" : "border-line hover:border-[rgba(92,26,38,.3)]"}`;
  return (
    <form className="space-y-5" onSubmit={form(() => run(() => signupPlan(pick || null, cycle), () => undefined))}>
      <Heading hint={direct ? "Access starts once you have paid." : "No card needed for the free trial."}>{direct ? "Pick your plan" : "Pick how to start"}</Heading>
      <div role="group" aria-label="Billing cycle" className="grid grid-cols-2 gap-1 rounded-full bg-[rgba(42,14,19,.06)] p-1">
        {(["monthly", "yearly"] as const).map((k) => (
          <button key={k} type="button" aria-pressed={cycle === k} onClick={() => setCycle(k)} className={`min-h-10 cursor-pointer rounded-full text-sm font-semibold capitalize transition ${cycle === k ? "bg-white text-ink shadow-sm" : "text-ink-3"}`}>
            {k}
          </button>
        ))}
      </div>
      <div role="radiogroup" aria-label="Plan" className="space-y-3">
        {!direct && (
          <button type="button" role="radio" aria-checked={pick === ""} onClick={() => setPick("")} className={card(pick === "")}>
            <span className="block font-bold text-ink">Start free trial</span>
            <span className="block text-sm text-ink-2">{trial ? `${trial} days of full access, no payment now.` : "Full access, no payment now."}</span>
          </button>
        )}
        {me.plans.map((p) => (
          <button key={p.key} type="button" role="radio" aria-checked={pick === p.key} onClick={() => setPick(p.key)} className={card(pick === p.key)}>
            <span className="flex items-baseline justify-between gap-3">
              <span className="font-bold text-ink">{p.name}</span>
              <span className="font-bold text-ink">
                {rupees(cycle === "yearly" ? p.yearly_price : p.monthly_price)}
                <span className="text-sm font-medium text-ink-3"> / {cycle === "yearly" ? "year" : "month"}</span>
              </span>
            </span>
            {p.tagline && <span className="block text-sm text-ink-2">{p.tagline}</span>}
            <span className="mt-1 block text-[13px] text-ink-3">{(p.features ?? []).slice(0, 3).join(" · ")}</span>
          </button>
        ))}
      </div>
      <Submit busy={busy}>{pick ? "Continue to payment →" : "Start free trial →"}</Submit>
    </form>
  );
}
