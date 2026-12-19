"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { PageSkeleton, usePageData, useRoleGate } from "@/components/browser-page";
import { inputClass } from "@/components/form";
import { EmptyState, PageHero, Panel, Segmented, StatusPill, heroSecondary, plural } from "@/components/kit";
import { Pagination, toParams } from "@/components/list-tools";
import { secondaryButtonClass } from "@/components/ui";
import type { PageMeta } from "@/lib/admin-api";
import { ROLE_LABELS } from "@/lib/roles";
import { useBrowserData } from "@/lib/use-browser-data";
import { SplitBar } from "../dashboard-parts";
import { CsvButton, REFRESH_MS, UserCell, istDay, when, type Person, type SchoolRef } from "./shared";

// not in legacy (2026-12-05): the Login activity dashboard (super admin only), loaded in the browser.
const BASE = "/app/login-activity";
const DAY = 86_400_000;
const COLORS = { success: "var(--success)", failed: "var(--danger)", rate_limited: "var(--warning)" };
const KEYS = ["days", "from", "to", "role", "school", "app", "event", "result", "method", "q", "page"];

type Counts = { success: number; failed: number; rate_limited: number };
type Dashboard = {
  range: { from: string; to: string };
  totals: { attempts: number; success: number; failed: number; rate_limited: number; blocked: number; unique_users: number; success_rate: number | null; active_sessions: number };
  by_day: (Counts & { date: string })[];
  by_method: (Counts & { method: string | null })[];
  by_app: (Counts & { app: string | null })[];
  by_role: (Counts & { role: string | null })[];
  suspicious: {
    accounts: { user: Person | null; identifier: string | null; failures: number; last_at: string; ips: string[] }[];
    ips: { ip: string; failures: number; accounts: number; last_at: string }[];
  };
  recent: { user: Person | null; school: SchoolRef | null; method: string | null; app: string | null; device: string | null; ip: string | null; created_at: string }[];
};
type Ev = {
  id: number; event: string; method: string | null; app: string | null; result: string; reason: string | null; identifier: string | null;
  ip: string | null; device: string | null; created_at: string; user: Person | null; school: SchoolRef | null;
};

const METHODS: Record<string, string> = { password: "Password", otp: "Phone OTP", invite: "Invite link", handoff: "App to web", school_page: "School sign-in page" };
const EVENTS: Record<string, string> = { login: "Sign-in", logout: "Sign-out", logout_others: "Signed out other devices", logout_all: "Signed out everywhere", session_revoked: "Session ended", password_reset: "Password reset" };
const RESULTS: Record<string, string> = { success: "Success", failed: "Failed", rate_limited: "Rate limited", inactive: "Inactive account", invited: "Not set up yet", otp_invalid: "Wrong code", otp_expired: "Code expired" };
const APPS: Record<string, string> = { web: "Web", mobile: "Mobile app" };
const tone = (r: string) => (r === "success" ? "success" : r === "rate_limited" ? "warning" : r === "failed" || r === "otp_invalid" ? "danger" : "neutral") as "success" | "warning" | "danger" | "neutral";
const ago = (iso: string) => {
  const m = Math.max(0, Math.round((Date.now() - new Date(iso).getTime()) / 60_000));
  return m < 60 ? `${m} min ago` : m < 1440 ? `${Math.round(m / 60)} h ago` : `${Math.round(m / 1440)} d ago`;
};
const roleName = (r: string | null) => (r ? (ROLE_LABELS[r as keyof typeof ROLE_LABELS] ?? r) : "Unknown");

export function LoginActivityClient() {
  const { ok } = useRoleGate(["super_admin"]);
  const router = useRouter();
  const [now, setNow] = useState(() => Date.now());
  const params = toParams(Object.fromEntries(useSearchParams()), KEYS);
  const custom = !!(params.get("from") && params.get("to"));
  const days = custom ? 0 : [1, 30].includes(Number(params.get("days"))) ? Number(params.get("days")) : 7;
  const to = custom ? params.get("to")! : istDay(now);
  const from = custom ? params.get("from")! : istDay(now - (days - 1) * DAY);
  const role = params.get("role") ?? "";
  const school = params.get("school") ?? "";
  const app = params.get("app") ?? "";
  const valid = from <= to;

  const scope = { from, to, role, school, app };
  const dash = usePageData<Dashboard>(ok && valid ? "/super/login-activity/dashboard" : null, scope, "the login activity");
  const ev = useBrowserData<Ev[]>(ok && valid ? "/super/login-activity/events" : null, {
    ...scope, event: params.get("event") ?? "", result: params.get("result") ?? "", method: params.get("method") ?? "", q: params.get("q") ?? "",
    page: params.get("page") ?? undefined, per_page: 20,
  });
  const schools = useBrowserData<{ id: number; name: string }[]>(ok ? "/super/schools" : null, { per_page: 100 });

  const { reload: r1 } = dash, { reload: r2 } = ev;
  useEffect(() => {
    if (!ok) return;
    const id = setInterval(() => {
      if (document.visibilityState !== "visible") return;
      setNow(Date.now());
      void Promise.all([r1(), r2()]);
    }, REFRESH_MS);
    return () => clearInterval(id);
  }, [ok, r1, r2]);

  if (!ok) return null;
  const go = (changes: Record<string, string>) => {
    const next = new URLSearchParams(params);
    for (const [k, v] of Object.entries(changes)) {
      if (v) next.set(k, v);
      else next.delete(k);
    }
    next.delete("page");
    router.replace(next.size ? `${BASE}?${next}` : BASE, { scroll: false });
  };
  const keep = (drop: string[], add: Record<string, string> = {}) =>
    `${BASE}?${new URLSearchParams({ ...Object.fromEntries([...params].filter(([k]) => !drop.includes(k))), ...add })}`;
  const d = dash.data;
  const select = (label: string, value: string, key: string, options: [string, string][], all: string) => (
    <label className="text-xs text-ink-3">{label}
      <select value={value} onChange={(e) => go({ [key]: e.target.value })} className={`${inputClass} mt-1 block max-w-48`}>
        <option value="">{all}</option>
        {options.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
      </select>
    </label>
  );

  return (
    <div className="space-y-6">
      <PageHero
        eyebrow="System"
        icon="🔐"
        title="Login activity"
        subtitle="Who signed in, from where, and which attempts failed or were blocked. Sign-in events are kept for 180 days."
        actions={<Link href="/app/audit-log" className={heroSecondary}>Audit log</Link>}
      />

      <div className="flex flex-wrap items-end gap-3 rounded-2xl bg-card p-3 shadow-card ring-1 ring-line">
        <Segmented
          label="Date range"
          items={[[1, "Today"], [7, "7 days"], [30, "30 days"]].map(([n, l]) => ({
            key: String(n), label: l, on: days === n, href: keep(["days", "from", "to", "page"], n === 7 ? {} : { days: String(n) }),
          })).concat([{ key: "custom", label: "Custom", on: custom, href: keep(["days", "page"], { from, to }) }])}
        />
        {custom && (
          <>
            <label className="text-xs text-ink-3">From
              <input type="date" value={from} max={to} onChange={(e) => e.target.value && go({ from: e.target.value })} className={`${inputClass} mt-1 block`} />
            </label>
            <label className="text-xs text-ink-3">To
              <input type="date" value={to} min={from} onChange={(e) => e.target.value && go({ to: e.target.value })} className={`${inputClass} mt-1 block`} />
            </label>
          </>
        )}
        {select("Role", role, "role", Object.entries(ROLE_LABELS), "All roles")}
        {select("Institution", school, "school", (schools.data ?? []).map((s) => [String(s.id), s.name]), "All institutions")}
        {select("App", app, "app", Object.entries(APPS), "Web and app")}
        {dash.refreshing && <span className="pb-2 text-xs text-ink-3" role="status">Refreshing…</span>}
      </div>
      {!valid && <p role="alert" className="text-sm text-danger">The start date must not be after the end date.</p>}

      {dash.gate || !d ? (valid ? (dash.gate ?? <PageSkeleton />) : null) : (
        <>
          <Kpis t={d.totals} />
          <Panel title="Sign-ins per day" subtitle={`${d.range.from} to ${d.range.to} (India time)`} action={<Legend />}>
            <DayChart days={d.by_day} />
          </Panel>
          <div className="grid gap-6 [&>*]:min-w-0 lg:grid-cols-3">
            <Panel title="By method"><Splits rows={d.by_method.map((r) => ({ key: String(r.method), title: r.method ? (METHODS[r.method] ?? r.method) : "Unknown", ...r }))} /></Panel>
            <Panel title="By app"><Splits rows={d.by_app.map((r) => ({ key: String(r.app), title: r.app ? (APPS[r.app] ?? r.app) : "Unknown", ...r }))} /></Panel>
            <Panel title="By role"><Splits rows={d.by_role.map((r) => ({ key: String(r.role), title: roleName(r.role), ...r }))} /></Panel>
          </div>
          <Panel flush title="Suspicious activity" subtitle="Accounts and addresses with 5 or more failed, wrong-code or rate-limited attempts in this range">
            <div className="grid gap-px bg-line [&>*]:min-w-0 [&>*]:bg-card lg:grid-cols-2">
              <div>
                <h3 className="px-5 pt-4 text-sm font-semibold text-ink">Accounts</h3>
                {d.suspicious.accounts.length ? (
                  <ul className="divide-y divide-line">
                    {d.suspicious.accounts.map((a, i) => (
                      <li key={i} className="flex items-start gap-3 px-5 py-3">
                        <div className="min-w-0 flex-1 text-sm">
                          {a.user ? <UserCell user={a.user} /> : <span className="font-mono text-ink">{a.identifier}<span className="block text-[11px] text-ink-3">No such account</span></span>}
                          <p className="mt-0.5 truncate text-[11px] text-ink-3">{a.ips.join(", ") || "—"} · last {ago(a.last_at)}</p>
                        </div>
                        <StatusPill tone="danger">{plural(a.failures, "failure")}</StatusPill>
                      </li>
                    ))}
                  </ul>
                ) : <EmptyState icon="✅" title="No suspicious accounts" hint="No account has 5 or more failed attempts." />}
              </div>
              <div>
                <h3 className="px-5 pt-4 text-sm font-semibold text-ink">IP addresses</h3>
                {d.suspicious.ips.length ? (
                  <ul className="divide-y divide-line">
                    {d.suspicious.ips.map((i) => (
                      <li key={i.ip} className="flex items-start gap-3 px-5 py-3">
                        <div className="min-w-0 flex-1 text-sm">
                          <button type="button" onClick={() => go({ q: i.ip })} className="font-mono font-medium text-brand hover:underline" title="Show this address's events">{i.ip}</button>
                          <p className="text-[11px] text-ink-3">{plural(i.accounts, "account")} · last {ago(i.last_at)}</p>
                        </div>
                        <StatusPill tone="danger">{plural(i.failures, "failure")}</StatusPill>
                      </li>
                    ))}
                  </ul>
                ) : <EmptyState icon="✅" title="No suspicious addresses" hint="No address has 5 or more failed attempts." />}
              </div>
            </div>
          </Panel>
          <Panel flush title="Recent sign-ins" subtitle="The last 20 successful sign-ins in this range">
            {d.recent.length ? (
              <ul className="divide-y divide-line">
                {d.recent.map((r, i) => (
                  <li key={i} className="flex flex-wrap items-start gap-x-4 gap-y-1 px-5 py-3 text-sm">
                    <div className="min-w-0 flex-1"><UserCell user={r.user} school={r.school} /></div>
                    <div className="text-xs text-ink-2">{r.method ? (METHODS[r.method] ?? r.method) : "—"} · {r.app ? (APPS[r.app] ?? r.app) : "—"}<span className="block text-ink-3">{r.device ?? "Unknown device"} · {r.ip ?? "no IP"}</span></div>
                    <span className="whitespace-nowrap text-xs tabular-nums text-ink-3">{when(r.created_at)}</span>
                  </li>
                ))}
              </ul>
            ) : <EmptyState icon="🔐" title="No sign-ins" hint="Nobody signed in during this range." />}
          </Panel>
        </>
      )}

      <Events ev={ev} params={params} go={go} keep={keep} scope={{ from, to, role, school, app }} />
    </div>
  );
}

const Legend = () => (
  <ul className="flex items-center gap-3 text-xs text-ink-2">
    {([["success", "Success"], ["failed", "Failed"], ["rate_limited", "Rate limited"]] as const).map(([s, l]) => (
      <li key={s} className="inline-flex items-center gap-1.5"><span aria-hidden className="size-2.5 rounded-sm" style={{ background: COLORS[s] }} />{l}</li>
    ))}
  </ul>
);

function Kpis({ t }: { t: Dashboard["totals"] }) {
  const cards: [string, string, string?][] = [
    ["Attempts", String(t.attempts)],
    ["Successful", String(t.success), COLORS.success],
    ["Failed", String(t.failed), COLORS.failed],
    ["Rate limited", String(t.rate_limited), COLORS.rate_limited],
    ["Blocked", String(t.blocked)],
    ["Unique users", String(t.unique_users)],
    ["Success rate", t.success_rate === null ? "—" : `${Math.round(t.success_rate * 100)}%`],
    ["Active sessions", String(t.active_sessions)],
  ];
  const hints: Record<string, string> = { Failed: "wrong password or code", Blocked: "inactive or not set up", "Active sessions": "signed in right now", "Unique users": "who signed in" };
  return (
    <dl className="grid grid-cols-2 gap-3 md:grid-cols-4">
      {cards.map(([k, v, color]) => (
        <div key={k} className="min-w-0 rounded-2xl bg-card p-4 shadow-card ring-1 ring-line" style={color ? { borderTop: `3px solid ${color}` } : undefined}>
          <dt className="text-xs text-ink-3">{k}</dt>
          <dd className="text-2xl font-semibold tabular-nums text-ink">{v}</dd>
          {hints[k] && <dd className="truncate text-[11px] text-ink-3">{hints[k]}</dd>}
        </div>
      ))}
    </dl>
  );
}

/** Stacked daily bars (success, failed, rate limited). SVG with native tooltips, as on the Payment status page. */
function DayChart({ days }: { days: Dashboard["by_day"] }) {
  const W = 720, H = 220, pad = { t: 10, r: 8, b: 26, l: 34 };
  const top = Math.max(1, ...days.map((x) => x.success + x.failed + x.rate_limited));
  const step = 10 ** Math.floor(Math.log10(top));
  const max = Math.ceil(top / step) * step;
  const iw = W - pad.l - pad.r, ih = H - pad.t - pad.b;
  const slot = iw / days.length, bw = Math.max(2, Math.min(28, slot * 0.7));
  const y = (v: number) => pad.t + ih - (v / max) * ih;
  const every = Math.ceil(days.length / 8);
  if (!days.some((x) => x.success + x.failed + x.rate_limited)) return <EmptyState icon="📊" title="No sign-in attempts in this range" />;
  return (
    <svg role="img" aria-label="Sign-in attempts per day: successful, failed and rate limited" viewBox={`0 0 ${W} ${H}`} className="h-auto w-full">
      {[0, 0.5, 1].map((f) => (
        <g key={f}>
          <line x1={pad.l} x2={W - pad.r} y1={y(max * f)} y2={y(max * f)} stroke="var(--border)" strokeDasharray={f ? "3 4" : undefined} />
          <text x={pad.l - 6} y={y(max * f) + 4} textAnchor="end" fontSize="10" fill="var(--text-3)">{Math.round(max * f)}</text>
        </g>
      ))}
      {days.map((x, i) => {
        const bx = pad.l + i * slot + (slot - bw) / 2;
        let acc = 0;
        return (
          <g key={x.date}>
            <title>{`${x.date}: ${x.success} successful, ${x.failed} failed, ${x.rate_limited} rate limited`}</title>
            {(["success", "failed", "rate_limited"] as const).map((s) => {
              const h = (x[s] / max) * ih;
              const yy = y(acc + x[s]);
              acc += x[s];
              return h > 0 ? <rect key={s} x={bx} y={yy} width={bw} height={h} fill={COLORS[s]} /> : null;
            })}
            {i % every === 0 && <text x={bx + bw / 2} y={H - 8} textAnchor="middle" fontSize="10" fill="var(--text-3)">{x.date.slice(5)}</text>}
          </g>
        );
      })}
    </svg>
  );
}

function Splits({ rows }: { rows: (Counts & { key: string; title: string })[] }) {
  if (!rows.length) return <EmptyState icon="📊" title="No attempts in this range" />;
  return (
    <div className="space-y-4">
      {rows.map((r) => (
        <SplitBar key={r.key} title={r.title} segs={[
          { label: "Success", value: r.success, color: COLORS.success },
          { label: "Failed", value: r.failed, color: COLORS.failed },
          { label: "Rate limited", value: r.rate_limited, color: COLORS.rate_limited },
        ]} />
      ))}
    </div>
  );
}

function Events({ ev, params, go, keep, scope }: {
  ev: ReturnType<typeof useBrowserData<Ev[]>>; params: URLSearchParams; go: (c: Record<string, string>) => void;
  keep: (drop: string[], add?: Record<string, string>) => string; scope: Record<string, string>;
}) {
  const meta = ev.meta as unknown as PageMeta | null;
  const q = params.get("q") ?? "";
  const pick = (label: string, key: string, options: Record<string, string>, all: string) => (
    <label className="text-xs text-ink-3">{label}
      <select value={params.get(key) ?? ""} onChange={(e) => go({ [key]: e.target.value })} className={`${inputClass} mt-1 block max-w-44`}>
        <option value="">{all}</option>
        {Object.entries(options).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
      </select>
    </label>
  );
  const csv = Object.fromEntries(["event", "result", "method", "q"].map((k) => [k, params.get(k) ?? ""]));
  return (
    <Panel
      flush
      title="Events"
      subtitle={meta ? `${plural(meta.total, "event")}, newest first` : undefined}
      action={<CsvButton path="/super/login-activity/events.csv" params={{ ...scope, ...csv }} file="login-events.csv" />}
    >
      <div className="flex flex-wrap items-end gap-3 border-b border-line px-5 py-3">
        {pick("Event", "event", EVENTS, "All events")}
        {pick("Result", "result", RESULTS, "All results")}
        {pick("Method", "method", METHODS, "All methods")}
        <form role="search" onSubmit={(e) => { e.preventDefault(); go({ q: String(new FormData(e.currentTarget).get("q") ?? "").trim() }); }} className="flex min-w-52 flex-1 gap-2">
          <input key={q} type="search" name="q" defaultValue={q} placeholder="Name, email or IP address" aria-label="Search events" maxLength={100} className={`${inputClass} min-w-0 flex-1`} />
          <button className={secondaryButtonClass}>Search</button>
        </form>
        {["event", "result", "method", "q"].some((k) => params.get(k)) && <Link href={keep(["event", "result", "method", "q", "page"])} className="pb-2 text-xs text-brand hover:underline">Clear filters</Link>}
      </div>
      {ev.error ? (
        <EmptyState icon="⚠️" title="Couldn't load events" hint={ev.error.message} action={<button type="button" onClick={() => void ev.reload()} className={heroSecondary}>Try again</button>} />
      ) : !ev.data ? (
        <PageSkeleton label="Loading events" />
      ) : ev.data.length ? (
        <div className="overflow-x-auto">
          <table className="data-table">
            <thead><tr><th>Time</th><th>Who</th><th>Event</th><th>Result</th><th>Method</th><th>Device</th><th>IP</th></tr></thead>
            <tbody>
              {ev.data.map((r) => (
                <tr key={r.id}>
                  <td className="whitespace-nowrap">{when(r.created_at)}</td>
                  <td className="min-w-40">
                    {r.user ? <UserCell user={r.user} school={r.school} /> : r.identifier ? <span className="font-mono text-ink-2">{r.identifier}<span className="block text-[11px] text-ink-3">No such account</span></span> : "—"}
                  </td>
                  <td>{EVENTS[r.event] ?? r.event}</td>
                  <td><StatusPill tone={tone(r.result)}>{RESULTS[r.result] ?? r.result}</StatusPill>{r.reason && <span className="block text-[11px] text-ink-3">{r.reason}</span>}</td>
                  <td>{r.method ? (METHODS[r.method] ?? r.method) : "—"}{r.app && <span className="block text-[11px] text-ink-3">{APPS[r.app] ?? r.app}</span>}</td>
                  <td>{r.device ?? "—"}</td>
                  <td className="font-mono text-[11px]">{r.ip ?? "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <EmptyState icon="🔐" title="No events" hint="Nothing matches these filters." />
      )}
      {meta && meta.last_page > 1 && (
        <div className="border-t border-line px-5 py-3">
          <Pagination base={BASE} params={params} page={meta.current_page} lastPage={meta.last_page} perPage={meta.per_page} total={meta.total} />
        </div>
      )}
    </Panel>
  );
}
