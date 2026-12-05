"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { PageSkeleton, usePageData, useRoleGate } from "@/components/browser-page";
import { inputClass } from "@/components/form";
import { EmptyState, PageHero, Panel, Segmented, StatusPill, heroSecondary } from "@/components/kit";
import { Pagination, toParams } from "@/components/list-tools";
import { secondaryButtonClass } from "@/components/ui";
import type { PageMeta } from "@/lib/admin-api";
import { BROWSER_API_URL, accessToken } from "@/lib/browser-api";
import { paise } from "@/lib/money";
import { useBrowserData } from "@/lib/use-browser-data";
import { SplitBar } from "../dashboard-parts";
import { cap, plural, statusTone } from "../billing/money-kit";
import { DeliveryBadges, ResendButton, type Delivery as InvoiceDelivery } from "../billing/invoice-delivery";

// not in legacy (2026-12-05): the payment gateway status dashboard (super admin and accounts), loaded in the browser.
const BASE = "/app/payment-status";
const DAY = 86_400_000;
const REFRESH_MS = 60_000;
const istDay = (t: number) => new Date(t + 19_800_000).toISOString().slice(0, 10);
const when = (iso: string | null) =>
  iso ? new Date(iso).toLocaleString("en-IN", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", timeZone: "Asia/Kolkata" }) : "—";
const ago = (iso: string | null) => {
  if (!iso) return "never";
  const m = Math.max(0, Math.round((Date.now() - new Date(iso).getTime()) / 60_000));
  return m < 60 ? `${m} min ago` : m < 1440 ? `${Math.round(m / 60)} h ago` : `${Math.round(m / 1440)} d ago`;
};
const label = (s: string) => (s === "manual" ? "Manual grant" : cap(s));

type Day = { date: string; paid: number; failed: number; pending: number; paid_amount_paise: number };
type Split = { paid: number; failed: number; pending: number; paid_amount_paise: number };
type Short = { id: number; kind: string; who: string | null; plan: string; amount_paise: number; gateway: string; order_id: string | null; created_at: string };
type Health = {
  active: "razorpay" | "stripe" | "none"; mode: "live" | "test" | null; webhook_secret_set: boolean;
  last_webhook_at: string | null; last_webhook_ok: boolean | null; webhooks_24h: number; rejected_24h: number;
  last_paid_at: string | null; status: "ok" | "warning" | "down"; reason: string;
};
type Dashboard = {
  range: { from: string; to: string };
  totals: { count: number; paid: number; failed: number; pending: number; success_rate: number | null; paid_amount_paise: number; failed_amount_paise: number; pending_amount_paise: number };
  by_day: Day[]; by_gateway: (Split & { gateway: string })[]; by_kind: (Split & { kind: string })[];
  stale_pending: Short[]; recent_failures: (Short & { failure_reason: string | null; updated_at: string | null })[]; gateway: Health;
};
type Tx = {
  id: number; kind: string; school: { id: number; name: string } | null; user: { id: number; name: string; email: string | null } | null;
  plan: string; amount_paise: number; currency: string; status: string; gateway: string; order_id: string | null; payment_id: string | null;
  method: string | null; failure_reason: string | null; created_at: string; paid_at: string | null;
  // not in legacy (2026-12-05): the invoice issued for a paid payment, with its delivery state.
  invoice: ({ id: number; number: string } & InvoiceDelivery) | null;
};
type Delivery = { id: number; gateway: string; event: string; outcome: string; signature_ok: boolean; error: string | null; created_at: string };

const COLORS = { paid: "var(--success)", pending: "var(--warning)", failed: "var(--danger)" };
const KEYS = ["gateway", "kind", "status", "q", "from", "to", "days", "page"];

export function PaymentStatusClient() {
  const { user, ok } = useRoleGate(["super_admin", "accounts"]);
  const router = useRouter();
  const [now, setNow] = useState(() => Date.now()); // moves with each refresh, so "today" rolls over
  const params = toParams(Object.fromEntries(useSearchParams()), KEYS);
  const custom = !!(params.get("from") && params.get("to"));
  const days = custom ? 0 : [7, 90].includes(Number(params.get("days"))) ? Number(params.get("days")) : 30;
  const to = custom ? params.get("to")! : istDay(now);
  const from = custom ? params.get("from")! : istDay(now - (days - 1) * DAY);
  const gateway = params.get("gateway") ?? "";
  const kind = params.get("kind") ?? "";
  const status = params.get("status") ?? "";
  const q = params.get("q") ?? "";
  const valid = from <= to;

  const filters = { from, to, gateway, kind };
  const dash = usePageData<Dashboard>(ok && valid ? "/super/payments/dashboard" : null, filters, "the payment status");
  const tx = useBrowserData<Tx[]>(ok && valid ? "/super/payments/transactions" : null, { ...filters, status, q, page: params.get("page") ?? undefined, per_page: 20 });
  const events = useBrowserData<Delivery[]>(ok ? "/super/payments/events" : null);

  // Refresh every minute while the tab is visible.
  const { reload: r1 } = dash, { reload: r2 } = tx, { reload: r3 } = events;
  useEffect(() => {
    if (!ok) return;
    const id = setInterval(() => {
      if (document.visibilityState !== "visible") return;
      setNow(Date.now());
      void Promise.all([r1(), r2(), r3()]);
    }, REFRESH_MS);
    return () => clearInterval(id);
  }, [ok, r1, r2, r3]);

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
  const range = (d: number) => `${BASE}?${new URLSearchParams({ ...Object.fromEntries([...params].filter(([k]) => !["days", "from", "to", "page"].includes(k))), ...(d !== 30 && { days: String(d) }) })}`;
  const d = dash.data;

  return (
    <div className="space-y-6">
      <PageHero
        eyebrow="Revenue & billing"
        icon="🚦"
        title="Payment status"
        subtitle="Gateway transactions: successful, failed and pending payments from institutions and students, and whether the gateway is working."
        actions={
          <>
            <Link href="/app/payments" className={heroSecondary}>Institution payments</Link>
            <Link href="/app/revenue" className={heroSecondary}>Revenue</Link>
          </>
        }
      />

      <div className="flex flex-wrap items-end gap-3 rounded-2xl bg-card p-3 shadow-card ring-1 ring-line">
        <Segmented
          label="Date range"
          items={[7, 30, 90].map((n) => ({ key: String(n), href: range(n), on: days === n, label: `${n} days` }))
            .concat([{ key: "custom", href: custom ? `${BASE}?${params}` : `${BASE}?${new URLSearchParams({ ...Object.fromEntries(params), from, to })}`, on: custom, label: "Custom" }])}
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
        <label className="text-xs text-ink-3">Gateway
          <select value={gateway} onChange={(e) => go({ gateway: e.target.value })} className={`${inputClass} mt-1 block`}>
            <option value="">All gateways</option>
            {[...new Set(["razorpay", "stripe", "demo", "manual", ...(d?.by_gateway.map((g) => g.gateway) ?? [])])].map((g) => <option key={g} value={g}>{label(g)}</option>)}
          </select>
        </label>
        <label className="text-xs text-ink-3">Type
          <select value={kind} onChange={(e) => go({ kind: e.target.value })} className={`${inputClass} mt-1 block`}>
            <option value="">Institutions and students</option>
            <option value="school">Institutions</option>
            <option value="individual">Students</option>
          </select>
        </label>
        {dash.refreshing && <span className="pb-2 text-xs text-ink-3" role="status">Refreshing…</span>}
      </div>
      {!valid && <p role="alert" className="text-sm text-danger">The start date must not be after the end date.</p>}

      {dash.gate || !d ? (valid ? (dash.gate ?? <PageSkeleton />) : null) : (
        <>
          <HealthCard h={d.gateway} deliveries={events.data ?? []} superAdmin={user?.role === "super_admin"} />
          <Kpis t={d.totals} />
          <Panel title="Daily payments" subtitle={`${d.range.from} to ${d.range.to} (India time)`} action={<Legend />}>
            <DayChart days={d.by_day} />
          </Panel>
          <div className="grid gap-6 [&>*]:min-w-0 lg:grid-cols-2">
            <Panel title="By gateway">
              <Splits rows={d.by_gateway.map((g) => ({ key: g.gateway, title: label(g.gateway), ...g }))} />
            </Panel>
            <Panel title="By type">
              <Splits rows={d.by_kind.map((k) => ({ key: k.kind, title: k.kind === "school" ? "Institutions" : "Students", ...k }))} />
            </Panel>
          </div>
          <div className="grid gap-6 [&>*]:min-w-0 lg:grid-cols-2">
            <Panel flush title="Stuck pending" subtitle="Pending for over 30 minutes, any date (oldest first)">
              {d.stale_pending.length ? (
                <ul className="divide-y divide-line">
                  {d.stale_pending.map((r) => <Item key={r.id} r={r} note={`started ${ago(r.created_at)}`} />)}
                </ul>
              ) : <EmptyState icon="✅" title="Nothing stuck" hint="Every pending payment is under 30 minutes old." />}
            </Panel>
            <Panel flush title="Recent failures" subtitle="The last 10 failed payments in this range">
              {d.recent_failures.length ? (
                <ul className="divide-y divide-line">
                  {d.recent_failures.map((r) => <Item key={r.id} r={r} note={r.failure_reason ?? "No reason given"} />)}
                </ul>
              ) : <EmptyState icon="✅" title="No failures" hint="No failed payments in this range." />}
            </Panel>
          </div>
        </>
      )}

      <Transactions tx={tx} params={params} range={{ from, to }} status={status} q={q} go={go} />
    </div>
  );
}

const Legend = () => (
  <ul className="flex items-center gap-3 text-xs text-ink-2">
    {(["paid", "pending", "failed"] as const).map((s) => (
      <li key={s} className="inline-flex items-center gap-1.5"><span aria-hidden className="size-2.5 rounded-sm" style={{ background: COLORS[s] }} />{cap(s)}</li>
    ))}
  </ul>
);

function HealthCard({ h, deliveries, superAdmin }: { h: Health; deliveries: Delivery[]; superAdmin: boolean }) {
  const tone = h.status === "ok" ? "success" : h.status === "warning" ? "warning" : "danger";
  const row = (k: string, v: React.ReactNode) => (
    <div><dt className="text-[11px] text-ink-3">{k}</dt><dd className="text-sm font-medium text-ink">{v}</dd></div>
  );
  return (
    <Panel
      title="Gateway health"
      action={superAdmin && <Link href="/app/system/integrations" className={heroSecondary}>Integrations → Payments</Link>}
    >
      <div className="flex flex-wrap items-center gap-3">
        <StatusPill tone={tone}>{h.status === "ok" ? "Working" : h.status === "warning" ? "Needs attention" : "Not working"}</StatusPill>
        <p className="min-w-0 flex-1 text-sm text-ink-2">{h.reason}</p>
      </div>
      <dl className="mt-4 grid grid-cols-2 gap-4 border-t border-line pt-4 md:grid-cols-3 xl:grid-cols-6">
        {row("Active gateway", <>{h.active === "none" ? "None" : cap(h.active)}{h.mode && <span className="ml-1.5"><StatusPill tone={h.mode === "live" ? "success" : "neutral"}>{h.mode}</StatusPill></span>}</>)}
        {row("Webhook secret", h.webhook_secret_set ? "Set" : <span className="text-warning">Not set</span>)}
        {row("Last webhook", h.last_webhook_at ? <>{ago(h.last_webhook_at)} <span className={h.last_webhook_ok ? "text-success" : "text-danger"}>{h.last_webhook_ok ? "· ok" : "· failed"}</span></> : "None yet")}
        {row("Webhooks, 24 h", h.webhooks_24h)}
        {row("Rejected, 24 h", <span className={h.rejected_24h ? "text-danger" : ""}>{h.rejected_24h}</span>)}
        {row("Last successful payment", h.last_paid_at ? `${when(h.last_paid_at)} (${ago(h.last_paid_at)})` : "None yet")}
      </dl>
      {deliveries.length > 0 && (
        <details className="mt-4 border-t border-line pt-3">
          <summary className="cursor-pointer text-sm font-medium text-brand">Last webhook deliveries</summary>
          <ul className="mt-2 divide-y divide-line text-xs text-ink-2">
            {deliveries.slice(0, 8).map((e) => (
              <li key={e.id} className="flex flex-wrap items-center gap-x-3 gap-y-1 py-1.5">
                <span className="tabular-nums text-ink-3">{when(e.created_at)}</span>
                <span className="font-mono text-ink">{e.event}</span>
                <span>{cap(e.gateway)}</span>
                <StatusPill tone={e.outcome === "applied" ? "success" : e.outcome === "ignored" ? "neutral" : "danger"}>{e.outcome}</StatusPill>
                {!e.signature_ok && <span className="text-danger">bad signature</span>}
                {e.error && <span className="text-ink-3">{e.error}</span>}
              </li>
            ))}
          </ul>
        </details>
      )}
    </Panel>
  );
}

function Kpis({ t }: { t: Dashboard["totals"] }) {
  const cards: [string, string, string, string?][] = [
    ["Total", String(t.count), "payments in range"],
    ["Successful", String(t.paid), paise(t.paid_amount_paise), COLORS.paid],
    ["Failed", String(t.failed), paise(t.failed_amount_paise), COLORS.failed],
    ["Pending", String(t.pending), paise(t.pending_amount_paise), COLORS.pending],
    ["Success rate", t.success_rate === null ? "—" : `${Math.round(t.success_rate * 100)}%`, "paid of paid + failed"],
  ];
  return (
    <dl className="grid grid-cols-2 gap-3 lg:grid-cols-5">
      {cards.map(([k, v, hint, color]) => (
        <div key={k} className="min-w-0 rounded-2xl bg-card p-4 shadow-card ring-1 ring-line" style={color ? { borderTop: `3px solid ${color}` } : undefined}>
          <dt className="text-xs text-ink-3">{k}</dt>
          <dd className="text-2xl font-semibold tabular-nums text-ink">{v}</dd>
          <dd className="truncate text-[11px] text-ink-3">{hint}</dd>
        </div>
      ))}
    </dl>
  );
}

/** Stacked daily bars (paid, pending, failed counts). SVG with native tooltips, as on the Revenue page. */
function DayChart({ days }: { days: Day[] }) {
  const W = 720, H = 220, pad = { t: 10, r: 8, b: 26, l: 34 };
  const top = Math.max(1, ...days.map((x) => x.paid + x.pending + x.failed));
  const step = 10 ** Math.floor(Math.log10(top));
  const max = Math.ceil(top / step) * step;
  const iw = W - pad.l - pad.r, ih = H - pad.t - pad.b;
  const slot = iw / days.length, bw = Math.max(2, Math.min(28, slot * 0.7));
  const y = (v: number) => pad.t + ih - (v / max) * ih;
  const every = Math.ceil(days.length / 8);
  if (!days.some((x) => x.paid + x.pending + x.failed)) return <EmptyState icon="📊" title="No payments in this range" />;
  return (
    <svg role="img" aria-label="Payments per day: paid, pending and failed" viewBox={`0 0 ${W} ${H}`} className="h-auto w-full">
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
            <title>{`${x.date}: ${x.paid} paid (${paise(x.paid_amount_paise)}), ${x.pending} pending, ${x.failed} failed`}</title>
            {(["paid", "pending", "failed"] as const).map((s) => {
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

function Splits({ rows }: { rows: (Split & { key: string; title: string })[] }) {
  if (!rows.length) return <EmptyState icon="📊" title="No payments in this range" />;
  return (
    <div className="space-y-4">
      {rows.map((r) => (
        <div key={r.key}>
          <SplitBar title={r.title} segs={[
            { label: "Paid", value: r.paid, color: COLORS.paid },
            { label: "Pending", value: r.pending, color: COLORS.pending },
            { label: "Failed", value: r.failed, color: COLORS.failed },
          ]} />
          <p className="mt-1 text-[11px] text-ink-3">{paise(r.paid_amount_paise)} collected</p>
        </div>
      ))}
    </div>
  );
}

function Item({ r, note }: { r: Short; note: string }) {
  return (
    <li className="flex items-center gap-3 px-5 py-3">
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-medium text-ink">{r.who ?? "—"}</p>
        <p className="truncate text-[11px] text-ink-3">{cap(r.plan)} · {label(r.gateway)} · {r.kind === "school" ? "institution" : "student"}{r.order_id ? ` · ${r.order_id}` : ""}</p>
        <p className="text-[11px] text-ink-2">{note}</p>
      </div>
      <b className="shrink-0 text-sm tabular-nums text-ink">{paise(r.amount_paise)}</b>
    </li>
  );
}

function Transactions({ tx, params, range, status, q, go }: { tx: ReturnType<typeof useBrowserData<Tx[]>>; params: URLSearchParams; range: { from: string; to: string }; status: string; q: string; go: (c: Record<string, string>) => void }) {
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const meta = tx.meta as unknown as PageMeta | null;
  const exportCsv = async () => {
    setBusy(true);
    setErr(null);
    try {
      const url = new URL(`${BROWSER_API_URL}/super/payments/transactions.csv`, window.location.origin);
      for (const k of ["status", "gateway", "kind", "q"]) if (params.get(k)) url.searchParams.set(k, params.get(k)!);
      // The range shown (7/30/90 days) is not in the URL: send it explicitly.
      url.searchParams.set("from", range.from);
      url.searchParams.set("to", range.to);
      const res = await fetch(url, { headers: { Authorization: `Bearer ${await accessToken()}` } });
      if (!res.ok) throw new Error();
      const a = document.createElement("a");
      a.href = URL.createObjectURL(await res.blob());
      a.download = "payment-transactions.csv";
      a.click();
      URL.revokeObjectURL(a.href);
    } catch {
      setErr("Couldn't download the CSV. Try again.");
    } finally {
      setBusy(false);
    }
  };
  const [draft, setDraft] = useState(q);
  return (
    <Panel
      flush
      title="Transactions"
      subtitle={meta ? `${plural(meta.total, "payment")}, newest first` : undefined}
      action={<button type="button" onClick={() => void exportCsv()} disabled={busy} className={secondaryButtonClass}>{busy ? "Preparing…" : "Download CSV"}</button>}
    >
      <div className="flex flex-wrap items-center gap-3 border-b border-line px-5 py-3">
        <Segmented
          label="Status"
          items={[["", "All"], ["paid", "Paid"], ["pending", "Pending"], ["failed", "Failed"]].map(([v, l]) => ({
            key: v || "all", on: status === v, label: l,
            href: `${BASE}?${new URLSearchParams({ ...Object.fromEntries([...params].filter(([k]) => !["status", "page"].includes(k))), ...(v && { status: v }) })}`,
          }))}
        />
        <form role="search" onSubmit={(e) => { e.preventDefault(); go({ q: draft.trim() }); }} className="flex min-w-52 flex-1 gap-2">
          <input type="search" value={draft} onChange={(e) => setDraft(e.target.value)} placeholder="Order or payment id, name, email" aria-label="Search transactions" maxLength={100} className={`${inputClass} min-w-0 flex-1`} />
          <button className={secondaryButtonClass}>Search</button>
        </form>
      </div>
      {err && <p role="alert" className="px-5 py-2 text-sm text-danger">{err}</p>}
      {tx.error ? (
        <EmptyState icon="⚠️" title="Couldn't load transactions" hint={tx.error.message} action={<button type="button" onClick={() => void tx.reload()} className={heroSecondary}>Try again</button>} />
      ) : !tx.data ? (
        <PageSkeleton label="Loading transactions" />
      ) : tx.data.length ? (
        <div className="overflow-x-auto">
          <table className="data-table">
            <thead>
              <tr><th>Date</th><th>Who</th><th>Plan</th><th className="num">Amount</th><th>Gateway</th><th>Status</th><th>Invoice</th><th>Reference</th></tr>
            </thead>
            <tbody>
              {tx.data.map((r) => (
                <tr key={r.id}>
                  <td className="whitespace-nowrap">{when(r.created_at)}</td>
                  <td className="min-w-40">
                    {r.school ? <Link href={`/app/institutions/${r.school.id}`} className="font-medium text-brand hover:underline">{r.school.name}</Link>
                      : r.user ? <><Link href={`/app/individual-students/${r.user.id}`} className="font-medium text-brand hover:underline">{r.user.name}</Link><span className="block text-[11px] text-ink-3">{r.user.email}</span></>
                      : "—"}
                  </td>
                  <td>{cap(r.plan)}</td>
                  <td className="num whitespace-nowrap">{paise(r.amount_paise)}</td>
                  <td>{label(r.gateway)}{r.method && <span className="block text-[11px] text-ink-3">{r.method}</span>}</td>
                  <td>
                    <StatusPill tone={statusTone(r.status)}>{cap(r.status)}</StatusPill>
                    {r.failure_reason && <span className="mt-1 block max-w-56 text-[11px] text-ink-3">{r.failure_reason}</span>}
                  </td>
                  <td className="min-w-36">
                    {r.invoice ? (
                      <span className="flex flex-col items-start gap-1">
                        <span className="font-mono text-[11px] text-ink-2">{r.invoice.number}</span>
                        <DeliveryBadges d={r.invoice} />
                        <ResendButton path={`/super/payments/${r.id}/resend-invoice`} onDone={() => void tx.reload()} />
                      </span>
                    ) : (
                      <span className="text-xs text-ink-3">{r.status === "paid" ? "No invoice" : "—"}</span>
                    )}
                  </td>
                  <td className="font-mono text-[11px] text-ink-3">{r.order_id}{r.payment_id && <span className="block">{r.payment_id}</span>}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <EmptyState icon="💳" title="No transactions" hint="Nothing matches these filters." />
      )}
      {meta && meta.last_page > 1 && (
        <div className="border-t border-line px-5 py-3">
          <Pagination base={BASE} params={params} page={meta.current_page} lastPage={meta.last_page} perPage={meta.per_page} total={meta.total} />
        </div>
      )}
    </Panel>
  );
}
