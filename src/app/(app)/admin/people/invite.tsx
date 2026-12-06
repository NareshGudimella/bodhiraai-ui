"use client";

import { useState } from "react";
import { useShell } from "@/components/client-shell";
import { BrowserApiError, browserApi } from "@/lib/browser-api";

/** not in legacy (2026-12-05): a student's, teacher's or parent's invite as the API returns it (link, expiry, channels started). */
export type InviteInfo = { url: string; expires_at: string; sent: { email: boolean; whatsapp: boolean };
  /** not in legacy (2026-12-05): the institute's own sign-in page, when its branding is on. */
  login_url?: string | null;
};

export const sentText = (i: InviteInfo) => {
  const ch = [i.sent.email && "email", i.sent.whatsapp && "WhatsApp"].filter(Boolean).join(" and ");
  return ch ? `Invite sent by ${ch}.` : "No message was sent (no email, or no WhatsApp set up). Share the link yourself.";
};

const day = (iso: string) =>
  new Date(iso).toLocaleString("en-IN", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit", timeZone: "Asia/Kolkata" });
/** not in legacy (2026-12-06): when the latest invite went out and when it expires, e.g. "Emailed 6 Dec, 10:30 am · expires 13 Dec, 10:30 am". */
export const inviteSentText = (i: { sent_email_at: string | null; sent_whatsapp_at: string | null; expires_at: string | null }) =>
  [
    i.sent_email_at && `Emailed ${day(i.sent_email_at)}`,
    i.sent_whatsapp_at && `WhatsApp ${day(i.sent_whatsapp_at)}`,
    !i.sent_email_at && !i.sent_whatsapp_at && "Invite not sent",
    i.expires_at && `expires ${day(i.expires_at)}`,
  ].filter(Boolean).join(" · ");

/** Copies `text`; false when the browser refuses (the caller then shows it). */
export const copy = (text: string) => navigator.clipboard.writeText(text).then(() => true, () => false);

/** The link in a read-only field with a Copy button. */
export function CopyLink({ url, label = "Invite link", button = "Copy invite link" }: { url: string; label?: string; button?: string }) {
  const [done, setDone] = useState(false);
  return (
    <div className="flex gap-2">
      <input
        readOnly
        value={url}
        aria-label={label}
        onFocus={(e) => e.currentTarget.select()}
        className="min-w-0 flex-1 rounded-lg bg-page px-3 py-2 font-mono text-xs text-ink ring-1 ring-line"
      />
      <button
        type="button"
        onClick={() => void copy(url).then((ok) => setDone(ok))}
        className="shrink-0 rounded-lg bg-brand px-3 py-2 text-xs font-semibold text-on-brand"
      >
        {done ? "Copied" : button}
      </button>
    </div>
  );
}

/** not in legacy (2026-12-05): the institute's sign-in page, to share next to an invite link. */
export function SigninLink({ url }: { url: string }) {
  return (
    <div className="space-y-1.5">
      <p className="text-xs text-ink-3">Share the institution&apos;s sign-in page too: where they sign in next time.</p>
      <CopyLink url={url} label="Sign-in link" button="Copy sign-in link" />
    </div>
  );
}

const btn = "rounded-lg px-2.5 py-1 text-xs font-medium text-ink-2 ring-1 ring-line transition hover:bg-page hover:text-ink disabled:opacity-50";

/**
 * "Resend invite" and "Copy invite link" for an invited student. Only the link's hash is stored, so both
 * ask the API for a fresh invite (the old link stops working); "Copy" sends nothing (notify: false) and
 * copies it, "Resend" sends it again by email / WhatsApp and says where it went.
 */
export function InviteActions({ userId, onDone }: { userId: number; onDone?: () => void }) {
  const loginUrl = useShell().user?.school?.branding?.login_url;
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<{ text: string; error?: boolean } | null>(null);
  const run = async (copyIt: boolean) => {
    setBusy(true);
    setNote(null);
    try {
      const invite = (await browserApi<InviteInfo>(`/admin/users/${userId}/invite`, { method: "POST", body: { notify: !copyIt } })).data;
      const copied = copyIt && (await copy(invite.url));
      setNote({
        text: copyIt
          ? copied
            ? "Link copied. The previous link no longer works."
            : `Copy this link: ${invite.url}`
          : `${sentText(invite)} The previous link no longer works.`,
      });
      onDone?.();
    } catch (e) {
      setNote({ text: e instanceof BrowserApiError ? e.message : "Something went wrong. Try again.", error: true });
    } finally {
      setBusy(false);
    }
  };
  return (
    <div className="flex flex-col items-end gap-1">
      <div className="flex gap-1.5">
        <button type="button" disabled={busy} onClick={() => void run(false)} className={btn}>
          Resend invite
        </button>
        <button type="button" disabled={busy} onClick={() => void run(true)} className={btn}>
          Copy invite link
        </button>
        {loginUrl && (
          <button type="button" onClick={() => void copy(loginUrl).then((ok) => setNote({ text: ok ? "Sign-in link copied." : `Copy this link: ${loginUrl}` }))} className={btn}>
            Copy sign-in link
          </button>
        )}
      </div>
      {note && (
        <p role={note.error ? "alert" : "status"} className={`max-w-xs break-all text-right text-xs ${note.error ? "text-danger" : "text-success"}`}>
          {note.text}
        </p>
      )}
    </div>
  );
}
