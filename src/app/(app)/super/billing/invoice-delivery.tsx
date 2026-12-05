"use client";

import { useState } from "react";
import { StatusPill } from "@/components/kit";
import { BrowserApiError, browserApi } from "@/lib/browser-api";

/** not in legacy (2026-12-05): how an invoice was delivered (email and WhatsApp), and the Resend action for super_admin / accounts. */
export type Delivery = { email_sent_at: string | null; whatsapp_sent_at: string | null; failed: boolean; error?: string | null };

export function DeliveryBadges({ d }: { d: Delivery | null }) {
  if (!d) return <span className="text-xs text-ink-3">No invoice</span>;
  const none = !d.email_sent_at && !d.whatsapp_sent_at && !d.failed;
  return (
    <span className="flex flex-wrap gap-1">
      {d.email_sent_at && <StatusPill tone="success">Emailed</StatusPill>}
      {d.whatsapp_sent_at && <StatusPill tone="success">WhatsApp sent</StatusPill>}
      {d.failed && (
        <span title={d.error ?? undefined}>
          <StatusPill tone="danger">Delivery failed</StatusPill>
        </span>
      )}
      {none && <StatusPill tone="neutral">Not sent</StatusPill>}
    </span>
  );
}

/** POSTs the resend endpoint, then `onDone()` to reload the list. */
export function ResendButton({ path, onDone }: { path: string; onDone: () => void }) {
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const run = async () => {
    setBusy(true);
    setErr(null);
    try {
      await browserApi(path, { method: "POST", body: {} });
      onDone();
    } catch (e) {
      setErr(e instanceof BrowserApiError ? e.message : "Couldn't resend. Try again.");
    } finally {
      setBusy(false);
    }
  };
  return (
    <span className="inline-flex flex-col items-start gap-1">
      <button type="button" onClick={() => void run()} disabled={busy} className="rounded-lg px-2.5 py-1 text-xs font-medium text-ink-2 ring-1 ring-line transition hover:bg-page hover:text-ink disabled:opacity-60">
        {busy ? "Sending…" : "Resend"}
      </button>
      {err && <span role="alert" className="max-w-48 text-[11px] text-danger">{err}</span>}
    </span>
  );
}
