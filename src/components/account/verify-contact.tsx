"use client";

import { useActionState, useEffect, useState, useTransition } from "react";
import { Panel } from "@/components/kit";
import { Pill, buttonClass, secondaryButtonClass } from "@/components/ui";
import { inputClass } from "@/components/form";
import {
  confirmContactCode,
  sendContactCode,
  type SendCodeResult,
} from "@/lib/account-actions";

type Channel = "email" | "phone";
const COOLDOWN = 60;

function Row({
  channel,
  label,
  value,
  verified,
  note,
  onChanged,
}: {
  channel: Channel;
  label: string;
  value: string | null;
  verified: boolean;
  note?: string;
  onChanged: () => void;
}) {
  const [sent, setSent] = useState<SendCodeResult>();
  // A failed (re)send keeps the code box: the earlier code may still be valid.
  const [err, setErr] = useState<SendCodeResult>();
  const [wait, setWait] = useState(0);
  const [sending, startSend] = useTransition();
  const [state, action, verifying] = useActionState(
    async (prev: Awaited<ReturnType<typeof confirmContactCode>>, form: FormData) => {
      const r = await confirmContactCode(channel, prev, form);
      if (r?.ok) onChanged();
      return r;
    },
    undefined,
  );
  useEffect(() => {
    if (wait <= 0) return;
    const id = setTimeout(() => setWait(wait - 1), 1000);
    return () => clearTimeout(id);
  }, [wait]);

  const send = () =>
    startSend(async () => {
      const r = await sendContactCode(channel);
      setErr(r.ok ? undefined : r);
      if (r.ok) {
        setSent(r);
        setWait(COOLDOWN);
      }
      if (r.verified) onChanged();
    });
  const codeError = state?.errors?.code?.[0] ?? (state?.ok === false ? state.message : undefined);
  const awaiting = !!sent;

  return (
    <div className="space-y-2 py-4 first:pt-0 last:pb-0">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
        <div className="min-w-0 flex-1">
          <p className="text-xs text-ink-3">{label}</p>
          <p className="truncate text-sm text-ink">
            {value ?? <span className="text-ink-3">Not set</span>}
          </p>
        </div>
        {value &&
          (verified ? (
            <Pill tone="success">Verified</Pill>
          ) : (
            <>
              <Pill tone="warning">Not verified</Pill>
              {!awaiting && !err?.unavailable && (
                <button
                  type="button"
                  onClick={send}
                  disabled={sending}
                  className={secondaryButtonClass}
                >
                  {sending ? "Sending…" : "Send code"}
                </button>
              )}
            </>
          ))}
      </div>
      {!value && (
        <p className="text-xs text-ink-3">Add one in your profile first.</p>
      )}
      {value && !verified && note && !awaiting && !err?.message && (
        <p className="text-xs text-ink-3">{note}</p>
      )}
      {err && (
        <p role="alert" className="text-xs text-danger">
          {err.message}
        </p>
      )}
      {awaiting && !verified && (
        <form action={action} className="space-y-2">
          <p className="text-xs text-ink-3">
            Code sent to {sent?.sent_to}. It is valid for 10 minutes.
          </p>
          <div className="flex flex-wrap items-start gap-2">
            <div>
              <input
                name="code"
                inputMode="numeric"
                autoComplete="one-time-code"
                pattern="[0-9]{6}"
                maxLength={6}
                required
                aria-label={`${label} verification code`}
                aria-invalid={!!codeError}
                placeholder="6-digit code"
                className={`${inputClass} w-36 tracking-widest`}
              />
              {codeError && (
                <p role="alert" className="mt-1 text-xs text-danger">
                  {codeError}
                </p>
              )}
            </div>
            <button disabled={verifying} className={buttonClass}>
              {verifying ? "Verifying…" : "Verify"}
            </button>
            <button
              type="button"
              onClick={send}
              disabled={sending || wait > 0}
              className={secondaryButtonClass}
            >
              {wait > 0 ? `Resend in ${wait}s` : "Resend"}
            </button>
          </div>
        </form>
      )}
      {state?.ok && (
        <p role="status" className="text-xs text-success">
          {state.message}
        </p>
      )}
    </div>
  );
}

/** not in legacy (2026-12-06): optional email and phone verification (the phone code comes on WhatsApp). */
export function VerificationPanel({
  user,
  onChanged,
}: {
  user: {
    email: string | null;
    phone: string | null;
    email_verified?: boolean;
    phone_verified?: boolean;
  };
  onChanged: () => void;
}) {
  return (
    <Panel
      id="verification"
      title="Verification"
      subtitle="Optional: confirm your email address and phone number."
      className="scroll-mt-20"
    >
      <div className="divide-y divide-line px-5 py-4">
        <Row
          channel="email"
          label="Email"
          value={user.email}
          verified={!!user.email_verified}
          onChanged={onChanged}
        />
        <Row
          channel="phone"
          label="Phone"
          value={user.phone}
          verified={!!user.phone_verified}
          note="We'll send a code on WhatsApp."
          onChanged={onChanged}
        />
      </div>
    </Panel>
  );
}
