"use client";

import { useState, type FormEvent } from "react";
import { useShell } from "@/components/client-shell";
import { Field, inputClass } from "@/components/form";
import { ModalButton, useModalClose } from "@/components/kit-dialog";
import { InviteActions, copy } from "@/app/(app)/admin/people/invite";
import { buttonClass, secondaryButtonClass } from "@/components/ui";
import { BrowserApiError, browserApi } from "@/lib/browser-api";
import { newPasswordProps } from "@/lib/input-limits";

type Done = { method: "link" | "set"; sent_to: string | null };

/** A strong random password (lower, upper, digit, symbol), made in the browser; shown once. */
function generate() {
  const sets = ["abcdefghijkmnpqrstuvwxyz", "ABCDEFGHJKLMNPQRSTUVWXYZ", "23456789", "!@#$%&*?"];
  const all = sets.join("");
  const pick = (s: string, n: number) => s[n % s.length];
  const r = crypto.getRandomValues(new Uint32Array(16));
  const chars = [...sets.map((s, i) => pick(s, r[i])), ...Array.from(r.slice(4), (n) => pick(all, n))];
  for (let i = chars.length - 1; i > 0; i--) {
    const j = crypto.getRandomValues(new Uint32Array(1))[0] % (i + 1);
    [chars[i], chars[j]] = [chars[j], chars[i]];
  }
  return chars.join("");
}

function ResetForm({ user, onDone }: { user: { id: number; name: string }; onDone?: () => void }) {
  const close = useModalClose();
  const [method, setMethod] = useState<"link" | "set">("link");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<{ message: string; field?: string } | null>(null);
  const [done, setDone] = useState<(Done & { password?: string }) | null>(null);
  const [copied, setCopied] = useState(false);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const r = (await browserApi<Done>(`/users/${user.id}/password-reset`, {
        method: "POST",
        body: method === "link" ? { method } : { method, password },
      })).data;
      setDone({ ...r, password: method === "set" ? password : undefined });
      setPassword("");
      onDone?.();
    } catch (err) {
      setError(
        err instanceof BrowserApiError
          ? { message: err.errors?.password?.[0] ?? err.message, field: err.errors?.password ? "password" : undefined }
          : { message: "Something went wrong. Try again." },
      );
    } finally {
      setBusy(false);
    }
  };

  if (done)
    return (
      <div className="space-y-4">
        {done.method === "link" ? (
          <p role="status" className="text-sm text-ink-2">
            A reset link was sent to <b className="text-ink">{done.sent_to}</b>. {user.name} is signed out of every device.
          </p>
        ) : (
          <div role="status" className="space-y-3 text-sm text-ink-2">
            <p>
              The new password is shown only now. Share it with {user.name}: they must change it when they sign in, and are signed out of every
              device.
            </p>
            <div className="flex gap-2">
              <input readOnly value={done.password} aria-label="New password" onFocus={(e) => e.currentTarget.select()} className="min-w-0 flex-1 rounded-lg bg-page px-3 py-2 font-mono text-sm text-ink ring-1 ring-line" />
              <button type="button" onClick={() => void copy(done.password ?? "").then(setCopied)} className={buttonClass}>
                {copied ? "Copied" : "Copy"}
              </button>
            </div>
          </div>
        )}
        <div className="flex justify-end border-t border-line pt-4">
          <button type="button" onClick={close ?? undefined} className={secondaryButtonClass}>
            Done
          </button>
        </div>
      </div>
    );

  return (
    <form onSubmit={(e) => void submit(e)} className="space-y-4">
      <fieldset className="space-y-2">
        <legend className="sr-only">How to reset</legend>
        {(
          [
            ["link", "Send a reset link", "Emails them the normal password-reset link. Needs an email address on the account."],
            ["set", "Set a new password", "You choose it (or generate one) and tell them. They must change it when they sign in."],
          ] as const
        ).map(([v, title, hint]) => (
          <label key={v} className="flex cursor-pointer gap-3 rounded-xl p-3 ring-1 ring-line has-[:checked]:bg-primary-light has-[:checked]:ring-brand/40">
            <input type="radio" name="method" checked={method === v} onChange={() => setMethod(v)} className="mt-1" />
            <span className="text-sm">
              <span className="block font-medium text-ink">{title}</span>
              <span className="block text-xs text-ink-3">{hint}</span>
            </span>
          </label>
        ))}
      </fieldset>
      {method === "set" && (
        <div className="space-y-2">
          <Field label="New password" error={error?.field ? [error.message] : undefined} hint="6 to 128 characters with an uppercase letter, a lowercase letter, a digit and a symbol.">
            <input name="password" required value={password} onChange={(e) => setPassword(e.target.value)} {...newPasswordProps()} className={inputClass} />
          </Field>
          <button type="button" onClick={() => setPassword(generate())} className={secondaryButtonClass}>
            Generate
          </button>
        </div>
      )}
      {error && !error.field && (
        <p role="alert" className="text-sm font-medium text-danger">
          {error.message}
        </p>
      )}
      <p className="text-xs text-ink-3">Either way, {user.name} is signed out everywhere and the reset is logged.</p>
      <div className="flex justify-end gap-2 border-t border-line pt-4">
        <button type="button" onClick={close ?? undefined} className={secondaryButtonClass}>
          Cancel
        </button>
        <button type="submit" disabled={busy} className={buttonClass}>
          {busy ? "Working…" : method === "link" ? "Send link" : "Set password"}
        </button>
      </div>
    </form>
  );
}

/**
 * not in legacy (2026-12-05): the "Reset password" action for a student, parent or school admin
 * (POST /users/:id/password-reset; the API enforces who may). Someone still 'invited' has no password yet:
 * an admin gets "Resend invite" instead, a teacher nothing.
 */
export function ResetPasswordButton({
  user,
  onDone,
  className = "rounded-lg px-2.5 py-1 text-xs font-medium text-ink-2 ring-1 ring-line transition hover:bg-page hover:text-ink",
}: {
  user: { id: number; name: string; status: string };
  onDone?: () => void;
  className?: string;
}) {
  const me = useShell().user;
  if (user.status === "invited")
    return me?.role === "admin" || me?.role === "branch_manager" ? <InviteActions userId={user.id} onDone={onDone} /> : null;
  return (
    <ModalButton label="Reset password" title={`Reset password: ${user.name}`} description="Choose how they get back into their account." className={className}>
      <ResetForm user={user} onDone={onDone} />
    </ModalButton>
  );
}
