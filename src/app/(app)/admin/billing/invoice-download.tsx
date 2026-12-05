"use client";

import { useState } from "react";
import { BROWSER_API_URL, accessToken } from "@/lib/browser-api";

/** not in legacy (2026-12-05): downloads an institution invoice PDF (the API checks it is this school's own). */
export function InvoiceDownload({ id, number }: { id: number; number: string }) {
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState(false);
  const run = async () => {
    setBusy(true);
    setErr(false);
    try {
      const res = await fetch(new URL(`${BROWSER_API_URL}/admin/billing/invoices/${id}/download`, window.location.origin), {
        headers: { Authorization: `Bearer ${await accessToken()}` },
      });
      if (!res.ok) throw new Error();
      const a = document.createElement("a");
      a.href = URL.createObjectURL(await res.blob());
      a.download = `${number}.pdf`;
      a.click();
      URL.revokeObjectURL(a.href);
    } catch {
      setErr(true);
    } finally {
      setBusy(false);
    }
  };
  return (
    <span className="inline-flex flex-col items-end gap-1">
      <button type="button" onClick={() => void run()} disabled={busy} className="rounded-lg px-2.5 py-1 text-xs font-medium text-ink-2 ring-1 ring-line transition hover:bg-page hover:text-ink disabled:opacity-60">
        {busy ? "Preparing…" : "Download PDF"}
      </button>
      {err && <span role="alert" className="text-[11px] text-danger">Couldn&apos;t download. Try again.</span>}
    </span>
  );
}
