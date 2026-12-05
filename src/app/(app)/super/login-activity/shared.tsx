"use client";

import Link from "next/link";
import { useState } from "react";
import { secondaryButtonClass } from "@/components/ui";
import { BROWSER_API_URL, accessToken } from "@/lib/browser-api";

// not in legacy (2026-12-05): small pieces shared by the Login activity and Audit log pages.
export type Person = { id: number; name: string | null; email: string | null; role: string | null };
export type SchoolRef = { id: number; name: string | null };

export const STAFF_ROLES = ["sales", "accounts", "cms_manager", "content_manager", "seo"];
export const REFRESH_MS = 60_000;
export const istDay = (t: number) => new Date(t + 19_800_000).toISOString().slice(0, 10);

export const when = (iso: string | null) =>
  iso ? new Date(iso).toLocaleString("en-IN", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", second: "2-digit", timeZone: "Asia/Kolkata" }) : "—";

/** The person, linked to their page in the super panel where there is one (staff accounts, their institution below). */
export function UserCell({ user, school }: { user: Person | null; school?: SchoolRef | null }) {
  if (!user) return <span className="text-ink-3">—</span>;
  const name = user.name || user.email || `#${user.id}`;
  return (
    <>
      {user.role && STAFF_ROLES.includes(user.role) ? (
        <Link href={`/app/staff/${user.id}`} className="font-medium text-brand hover:underline">{name}</Link>
      ) : (
        <span className="font-medium text-ink">{name}</span>
      )}
      {user.email && <span className="block text-[11px] text-ink-3">{user.email}</span>}
      {school?.id && <Link href={`/app/institutions/${school.id}`} className="block text-[11px] text-brand hover:underline">{school.name}</Link>}
    </>
  );
}

/** Downloads `path` (a CSV route of the API, with `params`) through the signed-in session. */
export function CsvButton({ path, params, file }: { path: string; params: Record<string, string>; file: string }) {
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const run = async () => {
    setBusy(true);
    setErr(null);
    try {
      const url = new URL(`${BROWSER_API_URL}${path}`, window.location.origin);
      for (const [k, v] of Object.entries(params)) if (v) url.searchParams.set(k, v);
      const res = await fetch(url, { headers: { Authorization: `Bearer ${await accessToken()}` } });
      if (!res.ok) throw new Error();
      const a = document.createElement("a");
      a.href = URL.createObjectURL(await res.blob());
      a.download = file;
      a.click();
      URL.revokeObjectURL(a.href);
    } catch {
      setErr("Couldn't download the CSV. Try again.");
    } finally {
      setBusy(false);
    }
  };
  return (
    <span className="inline-flex items-center gap-2">
      {err && <span role="alert" className="text-xs text-danger">{err}</span>}
      <button type="button" onClick={() => void run()} disabled={busy} className={secondaryButtonClass}>{busy ? "Preparing…" : "Download CSV"}</button>
    </span>
  );
}
