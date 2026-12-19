"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { PageSkeleton, usePageData, useRoleGate } from "@/components/browser-page";
import { inputClass } from "@/components/form";
import { EmptyState, PageHero, Panel, StatusPill } from "@/components/kit";
import { Pagination, toParams } from "@/components/list-tools";
import { secondaryButtonClass, buttonClass } from "@/components/ui";
import type { PageMeta } from "@/lib/admin-api";
import { REF_RE } from "@/lib/get-app";
import { mjY } from "@/lib/money";
import { useBrowserData } from "@/lib/use-browser-data";

const BASE = "/app/referrals";
type Row = { code: string; signups: number; paid: number; last_signup_at: string | null };
type Account = { id: number; name: string; email: string | null; phone: string | null; status: string; created_at: string | null; subscription: { plan: string; status: string } | null };

/** not in legacy (2026-12-05): referral codes from the app links, with sign-ups and paid accounts (super admin and sales). */
export function ReferralsClient() {
  const { ok } = useRoleGate(["super_admin", "sales"]);
  const params = toParams(Object.fromEntries(useSearchParams()), ["from", "to", "code", "page"]);
  const code = params.get("code");
  const query = Object.fromEntries([...params].filter(([k]) => k !== "code"));
  const { data, meta: rawMeta, gate } = usePageData<(Row | Account)[]>(
    ok ? (code ? `/super/referrals/${encodeURIComponent(code)}` : "/super/referrals") : null,
    query,
    "the referrals",
  );
  if (!ok) return null;
  const meta = rawMeta as unknown as PageMeta | null;
  const keep = (extra: Record<string, string>) => {
    const q = new URLSearchParams(params);
    for (const [k, v] of Object.entries(extra)) {
      if (v) q.set(k, v);
      else q.delete(k);
    }
    q.delete("page");
    return q.size ? `${BASE}?${q}` : BASE;
  };

  return (
    <div className="space-y-6">
      <PageHero
        eyebrow="App links"
        icon="🔗"
        title={code ? `Referral ${code}` : "Referrals"}
        subtitle="Students who signed up through a link with a referral code (/get-app?ref=CODE, or any site page with ?ref=CODE)."
      />
      <LinkBuilder />
      <form action={BASE} className="flex flex-wrap items-end gap-3 rounded-2xl bg-card p-3 shadow-card ring-1 ring-line">
        {code && <input type="hidden" name="code" value={code} />}
        <label className="text-xs text-ink-3">
          From
          <input type="date" name="from" defaultValue={params.get("from") ?? ""} className={`${inputClass} mt-1 block`} />
        </label>
        <label className="text-xs text-ink-3">
          To
          <input type="date" name="to" defaultValue={params.get("to") ?? ""} className={`${inputClass} mt-1 block`} />
        </label>
        <button className={buttonClass}>Filter</button>
        {(params.get("from") || params.get("to")) && (
          <Link href={keep({ from: "", to: "" })} className="py-2 text-sm font-medium text-brand hover:underline">
            Clear dates
          </Link>
        )}
        {code && (
          <Link href={keep({ code: "" })} className="py-2 text-sm font-medium text-brand hover:underline">
            All codes
          </Link>
        )}
      </form>

      {gate || !data || !meta ? (
        (gate ?? <PageSkeleton />)
      ) : (
        <Panel flush title={code ? "Accounts" : "Codes"} subtitle={`${meta.total} ${code ? "accounts" : "codes"}, most sign-ups first`}>
          {data.length ? (
            code ? (
              <Accounts rows={data as Account[]} />
            ) : (
              <Codes rows={data as Row[]} href={(c) => keep({ code: c })} />
            )
          ) : (
            <EmptyState icon="🔗" title="No referred sign-ups" hint="Share a link with ?ref=CODE; sign-ups through it show up here." />
          )}
        </Panel>
      )}
      {meta && meta.last_page > 1 && (
        <Pagination base={BASE} params={params} page={meta.current_page} lastPage={meta.last_page} perPage={meta.per_page} total={meta.total} />
      )}
    </div>
  );
}

const th = "px-5 py-2 text-left text-[11px] font-semibold uppercase tracking-wide text-ink-3";
const td = "px-5 py-3 text-sm text-ink-2";

function Codes({ rows, href }: { rows: Row[]; href: (code: string) => string }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full">
        <thead className="border-b border-line bg-page">
          <tr>
            <th className={th}>Code</th>
            <th className={th}>Sign-ups</th>
            <th className={th}>Paid</th>
            <th className={th}>Last sign-up</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-line">
          {rows.map((r) => (
            <tr key={r.code}>
              <td className={td}>
                <Link href={href(r.code)} className="font-mono font-semibold text-brand hover:underline">{r.code}</Link>
              </td>
              <td className={`${td} tabular-nums`}>{r.signups}</td>
              <td className={`${td} tabular-nums`}>{r.paid}</td>
              <td className={td}>{r.last_signup_at ? mjY(r.last_signup_at) : "—"}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function Accounts({ rows }: { rows: Account[] }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full">
        <thead className="border-b border-line bg-page">
          <tr>
            <th className={th}>Name</th>
            <th className={th}>Contact</th>
            <th className={th}>Signed up</th>
            <th className={th}>Plan</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-line">
          {rows.map((u) => (
            <tr key={u.id}>
              <td className={`${td} font-medium text-ink`}>
                <Link href={`/app/individual-students/${u.id}`} className="hover:underline">{u.name}</Link>
              </td>
              <td className={td}>{[u.email, u.phone].filter(Boolean).join(" · ") || "—"}</td>
              <td className={td}>{u.created_at ? mjY(u.created_at) : "—"}</td>
              <td className={td}>
                {u.subscription ? (
                  <StatusPill tone={u.subscription.status === "active" ? "success" : "warning"}>
                    <span className="capitalize">{u.subscription.plan.replace(/_/g, " ")} · {u.subscription.status}</span>
                  </StatusPill>
                ) : (
                  <StatusPill tone="neutral">No plan</StatusPill>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** Pick a school (optional), type a code, copy https://<site>/get-app[/<slug>]?ref=<code>. */
function LinkBuilder() {
  const schools = useBrowserData<{ id: number; name: string; slug?: string }[]>("/super/schools", { per_page: 100 });
  const [school, setSchool] = useState("");
  const [ref, setRef] = useState("");
  const [copied, setCopied] = useState(false);
  const valid = REF_RE.test(ref);
  const link = valid && typeof window !== "undefined" ? `${window.location.origin}/get-app${school ? `/${school}` : ""}?ref=${ref}` : "";
  return (
    <Panel title="Build a link" subtitle="Letters, digits, - and _ (3 to 32 characters). Pick a school to open its branded download page.">
      <div className="flex flex-wrap items-end gap-3">
        <label className="text-xs text-ink-3">
          School (optional)
          <select value={school} onChange={(e) => setSchool(e.target.value)} className={`${inputClass} mt-1 block`}>
            <option value="">Bodhira (no school)</option>
            {schools.data?.filter((s) => s.slug).map((s) => (
              <option key={s.id} value={s.slug}>{s.name}</option>
            ))}
          </select>
        </label>
        <label className="text-xs text-ink-3">
          Referral code
          <input value={ref} onChange={(e) => setRef(e.target.value.trim())} maxLength={32} placeholder="ASHA25" aria-invalid={!!ref && !valid} className={`${inputClass} mt-1 block font-mono`} />
        </label>
      </div>
      {ref && !valid && <p role="alert" className="mt-2 text-xs text-danger">Use 3 to 32 letters, digits, - or _.</p>}
      {link && (
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <input readOnly value={link} aria-label="App link" onFocus={(e) => e.currentTarget.select()} className={`${inputClass} min-w-0 flex-1 font-mono text-xs`} />
          <button
            type="button"
            onClick={() => void navigator.clipboard.writeText(link).then(() => (setCopied(true), setTimeout(() => setCopied(false), 2000)))}
            className={secondaryButtonClass}
          >
            {copied ? "Copied" : "Copy link"}
          </button>
        </div>
      )}
    </Panel>
  );
}
