"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect } from "react";
import { PageSkeleton, useRoleGate } from "@/components/browser-page";
import { inputClass } from "@/components/form";
import { EmptyState, PageHero, Panel, heroSecondary, plural } from "@/components/kit";
import { Pagination, toParams } from "@/components/list-tools";
import { secondaryButtonClass } from "@/components/ui";
import type { PageMeta } from "@/lib/admin-api";
import { useBrowserData } from "@/lib/use-browser-data";
import { CsvButton, REFRESH_MS, UserCell, when, type Person, type SchoolRef } from "../login-activity/shared";

// not in legacy (2026-12-05): the audit log (super admin only): admin and CMS actions recorded by the API.
const BASE = "/app/audit-log";
const KEYS = ["action", "school", "from", "to", "q", "page"];
type Row = {
  id: number; user: Person | null; school: SchoolRef | null; action: string; subject_type: string | null; subject_id: number | null;
  changes: unknown; ip_address: string | null; user_agent: string | null; created_at: string;
};

export function AuditLogClient() {
  const { ok } = useRoleGate(["super_admin"]);
  const router = useRouter();
  const params = toParams(Object.fromEntries(useSearchParams()), KEYS);
  const q = params.get("q") ?? "";
  const query = { ...Object.fromEntries(["action", "school", "from", "to", "q"].map((k) => [k, params.get(k) ?? ""])), page: params.get("page") ?? undefined, per_page: 25 };
  const list = useBrowserData<Row[]>(ok ? "/super/audit-logs" : null, query);
  const actions = useBrowserData<string[]>(ok ? "/super/audit-logs/actions" : null);
  const schools = useBrowserData<{ id: number; name: string }[]>(ok ? "/super/schools" : null, { per_page: 100 });
  const { reload } = list;
  useEffect(() => {
    if (!ok) return;
    const id = setInterval(() => document.visibilityState === "visible" && void reload(), REFRESH_MS);
    return () => clearInterval(id);
  }, [ok, reload]);
  if (!ok) return null;

  const meta = list.meta as unknown as PageMeta | null;
  const go = (changes: Record<string, string>) => {
    const next = new URLSearchParams(params);
    for (const [k, v] of Object.entries(changes)) {
      if (v) next.set(k, v);
      else next.delete(k);
    }
    next.delete("page");
    router.replace(next.size ? `${BASE}?${next}` : BASE, { scroll: false });
  };
  const from = params.get("from") ?? "", to = params.get("to") ?? "";
  const bad = !!from && !!to && from > to;
  const csvParams = Object.fromEntries(["action", "school", "from", "to", "q"].map((k) => [k, params.get(k) ?? ""]));

  return (
    <div className="space-y-6">
      <PageHero
        eyebrow="System"
        icon="📜"
        title="Audit log"
        subtitle="Changes made by admins and staff: settings, accounts, imports, website content and “Login as”. Sign-ins are on the Login activity page."
        actions={<Link href="/app/login-activity" className={heroSecondary}>Login activity</Link>}
      />
      <Panel
        flush
        title="Actions"
        subtitle={meta ? `${plural(meta.total, "entry", "entries")}, newest first` : undefined}
        action={<CsvButton path="/super/audit-logs/export.csv" params={csvParams} file="audit-log.csv" />}
      >
        <div className="flex flex-wrap items-end gap-3 border-b border-line px-5 py-3">
          <label className="text-xs text-ink-3">Action
            <select value={params.get("action") ?? ""} onChange={(e) => go({ action: e.target.value })} className={`${inputClass} mt-1 block max-w-56`}>
              <option value="">All actions</option>
              {(actions.data ?? []).map((a) => <option key={a} value={a}>{a}</option>)}
            </select>
          </label>
          <label className="text-xs text-ink-3">Institution
            <select value={params.get("school") ?? ""} onChange={(e) => go({ school: e.target.value })} className={`${inputClass} mt-1 block max-w-48`}>
              <option value="">All institutions</option>
              {(schools.data ?? []).map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
            </select>
          </label>
          <label className="text-xs text-ink-3">From
            <input type="date" value={from} max={to || undefined} onChange={(e) => go({ from: e.target.value })} className={`${inputClass} mt-1 block`} />
          </label>
          <label className="text-xs text-ink-3">To
            <input type="date" value={to} min={from || undefined} onChange={(e) => go({ to: e.target.value })} className={`${inputClass} mt-1 block`} />
          </label>
          <form role="search" onSubmit={(e) => { e.preventDefault(); go({ q: String(new FormData(e.currentTarget).get("q") ?? "").trim() }); }} className="flex min-w-52 flex-1 gap-2">
            <input key={q} type="search" name="q" defaultValue={q} placeholder="Action, name, email or IP" aria-label="Search the audit log" maxLength={100} className={`${inputClass} min-w-0 flex-1`} />
            <button className={secondaryButtonClass}>Search</button>
          </form>
          {KEYS.slice(0, 5).some((k) => params.get(k)) && <Link href={BASE} className="pb-2 text-xs text-brand hover:underline">Clear filters</Link>}
        </div>
        {bad && <p role="alert" className="px-5 py-2 text-sm text-danger">The start date must not be after the end date.</p>}
        {list.error ? (
          <EmptyState icon="⚠️" title="Couldn't load the audit log" hint={list.error.message} action={<button type="button" onClick={() => void list.reload()} className={heroSecondary}>Try again</button>} />
        ) : !list.data ? (
          <PageSkeleton label="Loading the audit log" />
        ) : list.data.length ? (
          <div className="overflow-x-auto">
            <table className="data-table">
              <thead><tr><th>Time</th><th>Who</th><th>Action</th><th>Subject</th><th>IP</th><th>Changes</th></tr></thead>
              <tbody>
                {list.data.map((r) => (
                  <tr key={r.id}>
                    <td className="whitespace-nowrap">{when(r.created_at)}</td>
                    <td className="min-w-40"><UserCell user={r.user} school={r.school} /></td>
                    <td className="font-mono text-xs text-ink">{r.action}</td>
                    <td className="text-xs">{r.subject_type ? `${r.subject_type.split("\\").pop()}${r.subject_id ? ` #${r.subject_id}` : ""}` : "—"}</td>
                    <td className="font-mono text-[11px]" title={r.user_agent ?? undefined}>{r.ip_address ?? "—"}</td>
                    <td className="min-w-32">
                      {r.changes ? (
                        <details>
                          <summary className="cursor-pointer text-xs font-medium text-brand">Show</summary>
                          <pre className="mt-1 max-h-64 max-w-md overflow-auto whitespace-pre-wrap break-words rounded-lg bg-line/40 p-2 text-[11px] text-ink-2">{JSON.stringify(r.changes, null, 2)}</pre>
                        </details>
                      ) : <span className="text-ink-3">—</span>}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <EmptyState icon="📜" title="No entries" hint="Nothing matches these filters." />
        )}
        {meta && meta.last_page > 1 && (
          <div className="border-t border-line px-5 py-3">
            <Pagination base={BASE} params={params} page={meta.current_page} lastPage={meta.last_page} perPage={meta.per_page} total={meta.total} />
          </div>
        )}
      </Panel>
    </div>
  );
}
