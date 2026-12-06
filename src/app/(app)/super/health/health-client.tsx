"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import {
  EmptyState,
  PageHero,
  Panel,
  StatusPill,
  heroSecondary,
} from "@/components/kit";
import { ProgressRing } from "@/components/charts/ProgressRing";
import { usePageData } from "@/components/browser-page";
import type { superApi } from "@/lib/super-api";

const cap = (s: string) =>
  s ? s.charAt(0).toUpperCase() + s.slice(1).replace(/_/g, " ") : s;
const bytes = (n: number | null | undefined) => {
  if (n == null) return "—";
  const u = ["B", "KB", "MB", "GB", "TB"];
  let i = 0;
  let v = n;
  while (v >= 1024 && i < u.length - 1) {
    v /= 1024;
    i++;
  }
  return `${v >= 100 || i === 0 ? Math.round(v) : v.toFixed(1)} ${u[i]}`;
};
const duration = (s: number) => {
  const d = Math.floor(s / 86400),
    h = Math.floor((s % 86400) / 3600),
    m = Math.floor((s % 3600) / 60);
  return d
    ? `${d}d ${h}h`
    : h
      ? `${h}h ${m}m`
      : m
        ? `${m}m ${s % 60}s`
        : `${s}s`;
};
const when = (iso: string | null | undefined) =>
  iso
    ? new Date(iso).toLocaleString("en-IN", {
        dateStyle: "medium",
        timeStyle: "short",
        timeZone: "Asia/Kolkata",
      })
    : "—";
const pct = (a: number, b: number) =>
  b > 0 ? Math.min(100, Math.round((a / b) * 100)) : 0;
const tone = (s: string) =>
  (s === "healthy" ? "success" : s === "down" ? "danger" : "warning") as
    "success" | "danger" | "warning";
const dot = (s: string) =>
  s === "healthy" ? "bg-success" : s === "down" ? "bg-danger" : "bg-warning";

const INTEGRATIONS: Record<string, [string, string]> = {
  storage: [
    "File storage (R2)",
    "Uploads and private files; local disk until set (development only)",
  ],
  sms: ["SMS (MSG91)", "Not used for sign-in codes (WhatsApp)"],
  payments: ["Payments", "Checkout gateway; demo mode until set"],
  ai: ["AI tutor (Claude)", "Canned replies until a key is set"],
};

/** A labelled meter: value / max with a bar that turns amber past 70% and red past 90%. */
function Meter({
  label,
  used,
  max,
  text,
}: {
  label: string;
  used: number;
  max: number;
  text: ReactNode;
}) {
  const p = pct(used, max);
  return (
    <div>
      <div className="flex items-baseline justify-between gap-3 text-xs">
        <span className="text-ink-3">{label}</span>
        <span className="tabular-nums text-ink-2">{text}</span>
      </div>
      <div
        className="mt-1.5 h-2 overflow-hidden rounded-full bg-primary-light"
        role="meter"
        aria-label={label}
        aria-valuenow={p}
        aria-valuemin={0}
        aria-valuemax={100}
      >
        <div
          className={`h-full rounded-full ${p > 90 ? "bg-danger" : p > 70 ? "bg-warning" : "bg-success"}`}
          style={{ width: `${Math.max(p, 2)}%` }}
        />
      </div>
    </div>
  );
}

function Facts({ items }: { items: [string, ReactNode][] }) {
  return (
    <dl className="grid grid-cols-2 gap-x-6 gap-y-4 sm:grid-cols-3">
      {items.map(([k, v]) => (
        <div key={k} className="min-w-0">
          <dt className="text-[11px] uppercase tracking-wide text-ink-3">
            {k}
          </dt>
          <dd className="mt-0.5 truncate text-sm font-medium tabular-nums text-ink">
            {v}
          </dd>
        </div>
      ))}
    </dl>
  );
}

/** 2026-11-30: loaded in the browser (not in legacy). */
export function SuperHealthClient() {
  const { data: h, gate } = usePageData<
    Awaited<ReturnType<typeof superApi.health>>
  >("/super/health", {}, "system health");
  if (gate || !h) return gate;
  const ok = h.overall === "healthy";
  const healthy = h.checks.filter((c) => c.status === "healthy").length;
  const timed = h.checks.filter((c) => c.latency_ms != null);
  const slowest = timed.length
    ? timed.reduce((a, b) => (b.latency_ms! > a.latency_ms! ? b : a))
    : null;
  const rt = h.runtime;
  const db = h.database;
  const ints = h.integrations ?? [];
  const configured = ints.filter((i) => i.configured).length;
  const tableMax = Math.max(1, ...(db?.tables ?? []).map((t) => t.bytes));
  const details: [string, ReactNode][] = [["Environment", h.environment]];
  if (h.node_version) details.push(["Node", h.node_version]);
  if (h.app_url)
    details.push([
      "App URL",
      <code key="u" className="break-all text-[12px]">
        {h.app_url}
      </code>,
    ]);
  details.push([
    "Checked",
    new Date(h.checked_at).toLocaleString("en-IN", {
      timeZone: "Asia/Kolkata",
    }),
  ]);

  return (
    <div className="space-y-6">
      <PageHero
        eyebrow="Platform"
        title="System health"
        subtitle="Live checks of every service the API depends on, plus runtime, database and integration status. Values are read when the page loads."
        icon={ok ? "✅" : "⚠️"}
        accent={ok ? "var(--success)" : "var(--warning)"}
        chips={[
          {
            label: cap(h.overall),
            tone: ok ? "success" : h.overall === "down" ? "danger" : "warning",
          },
        ]}
        details={details}
        actions={
          <a href="/app/system/health" className={heroSecondary}>
            ↻ Re-run checks
          </a>
        }
        stats={[
          {
            label: "Checks passing",
            value: `${healthy}/${h.checks.length}`,
            hint:
              healthy === h.checks.length
                ? "all services healthy"
                : `${h.checks.length - healthy} need attention`,
          },
          {
            label: "Slowest check",
            value: slowest ? `${slowest.latency_ms} ms` : "—",
            hint: slowest ? slowest.name : "no timed checks",
          },
          {
            label: "API uptime",
            value: rt ? duration(rt.uptime_s) : "—",
            hint: rt ? `since ${when(rt.started_at)}` : "not reported",
          },
          {
            label: "Integrations",
            value: ints.length ? `${configured}/${ints.length}` : "—",
            hint: ints.length
              ? configured === ints.length
                ? "all configured"
                : `${ints.length - configured} not configured`
              : "not reported",
          },
        ]}
        aside={
          <ProgressRing
            value={
              h.checks.length
                ? Math.round((healthy / h.checks.length) * 100)
                : null
            }
            label="Passing"
            size={76}
            color={ok ? "var(--success)" : "var(--warning)"}
          />
        }
      />

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)] [&>*]:min-w-0">
        <Panel
          title="Service checks"
          subtitle="Each dependency is probed on this request"
          flush
        >
          {h.checks.length ? (
            <ul className="divide-y divide-line">
              {h.checks.map((c) => (
                <li
                  key={c.name}
                  className="flex items-center gap-4 px-5 py-3.5"
                >
                  <span
                    aria-hidden
                    className={`relative size-2.5 shrink-0 rounded-full ${dot(c.status)}`}
                  >
                    {c.status === "healthy" && (
                      <span className="absolute inset-0 animate-ping rounded-full bg-success/40" />
                    )}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="font-medium text-ink">{c.name}</p>
                    <p className="break-words text-xs text-ink-3">
                      {c.detail ?? "—"}
                    </p>
                  </div>
                  {c.latency_ms != null && (
                    <span className="shrink-0 rounded-md bg-page px-1.5 py-0.5 text-[11px] tabular-nums text-ink-2 ring-1 ring-inset ring-line">
                      {c.latency_ms} ms
                    </span>
                  )}
                  <StatusPill tone={tone(c.status)}>{cap(c.status)}</StatusPill>
                </li>
              ))}
            </ul>
          ) : (
            <EmptyState title="No checks reported" />
          )}
        </Panel>

        <Panel
          title="Integrations"
          subtitle="Provider settings from the panel (secrets are never shown)"
          flush
          action={
            <Link
              href="/app/system/integrations"
              className="text-xs font-medium text-brand hover:underline"
            >
              Manage
            </Link>
          }
        >
          {ints.length ? (
            <ul className="divide-y divide-line">
              {ints.map((i) => {
                const [name, hint] = INTEGRATIONS[i.provider] ?? [
                  cap(i.provider),
                  "",
                ];
                return (
                  <li
                    key={i.provider}
                    className="flex items-center gap-3 px-5 py-3.5"
                  >
                    <span
                      aria-hidden
                      className={`size-2 shrink-0 rounded-full ${i.configured ? "bg-success" : "bg-ink-3/40"}`}
                    />
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-medium text-ink">{name}</p>
                      <p className="truncate text-[11px] text-ink-3">
                        {i.updated_at ? `Saved ${when(i.updated_at)}` : hint}
                      </p>
                    </div>
                    <StatusPill tone={i.configured ? "success" : "neutral"}>
                      {i.configured ? "Configured" : "Not set"}
                    </StatusPill>
                  </li>
                );
              })}
              <li className="px-5 py-3 text-[11px] text-ink-3">
                Mail is set under{" "}
                <Link
                  href="/app/system/email"
                  className="font-medium text-brand hover:underline"
                >
                  Mail settings
                </Link>
                ; its status is in Service checks.
              </li>
            </ul>
          ) : (
            <EmptyState
              title="Not reported"
              hint="This API version doesn't send integration status."
            />
          )}
        </Panel>
      </div>

      <div className="grid gap-6 lg:grid-cols-2 [&>*]:min-w-0">
        <Panel
          title="API runtime"
          subtitle="The API process that answered this request"
        >
          {rt ? (
            <div className="space-y-5">
              <Facts
                items={[
                  ["Uptime", duration(rt.uptime_s)],
                  ["Started", when(rt.started_at)],
                  ["Node", h.node_version ?? "—"],
                  ["Platform", rt.platform],
                  ["Timezone", rt.timezone],
                  ["CPUs", rt.cpus],
                ]}
              />
              <div className="space-y-3.5 border-t border-line pt-4">
                <Meter
                  label="CPU load (1 min)"
                  used={rt.load_avg[0] ?? 0}
                  max={rt.cpus}
                  text={
                    <>
                      {rt.load_avg.join(" · ")}{" "}
                      <span className="text-ink-3">(1, 5, 15 min)</span>
                    </>
                  }
                />
                <Meter
                  label="Process heap"
                  used={rt.memory.heap_used}
                  max={rt.memory.heap_total}
                  text={`${bytes(rt.memory.heap_used)} of ${bytes(rt.memory.heap_total)}`}
                />
                <Meter
                  label="Host memory in use"
                  used={rt.memory.system_total - rt.memory.system_free}
                  max={rt.memory.system_total}
                  text={`${bytes(rt.memory.system_total - rt.memory.system_free)} of ${bytes(rt.memory.system_total)}`}
                />
                <p className="text-[11px] text-ink-3">
                  Process memory (RSS):{" "}
                  <b className="font-medium text-ink-2">
                    {bytes(rt.memory.rss)}
                  </b>
                </p>
              </div>
            </div>
          ) : (
            <EmptyState title="Not reported" />
          )}
        </Panel>

        <Panel title="Database" subtitle="PostgreSQL behind the API">
          {db ? (
            <div className="space-y-5">
              <Facts
                items={[
                  ["Version", db.version ?? "—"],
                  ["Size", bytes(db.size_bytes)],
                  ["Server started", when(db.started_at)],
                  ["Migrations applied", db.migrations_applied ?? "—"],
                  ["Last migration", when(db.last_migration_at)],
                  [
                    "Name",
                    h.checks.find((c) => c.name.startsWith("PostgreSQL"))
                      ?.detail ?? "—",
                  ],
                ]}
              />
              {db.connections != null && db.max_connections != null && (
                <div className="border-t border-line pt-4">
                  <Meter
                    label="Connections"
                    used={db.connections}
                    max={db.max_connections}
                    text={`${db.connections} of ${db.max_connections}`}
                  />
                </div>
              )}
            </div>
          ) : (
            <EmptyState title="Not reported" />
          )}
        </Panel>
      </div>

      {h.queue && (
        <Panel
          title="Job queue"
          subtitle="BullMQ on Redis: invoices, emails, notifications and video transcoding"
        >
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {(["waiting", "active", "delayed", "failed"] as const).map((k) => (
              <div
                key={k}
                className="rounded-xl bg-page/60 p-3 ring-1 ring-inset ring-line"
              >
                <p className="text-[11px] uppercase tracking-wide text-ink-3">
                  {k}
                </p>
                <p
                  className={`text-xl font-semibold tabular-nums ${k === "failed" && h.queue![k] > 0 ? "text-danger" : "text-ink"}`}
                >
                  {h.queue![k].toLocaleString("en-IN")}
                </p>
              </div>
            ))}
          </div>
        </Panel>
      )}

      {!!db?.tables.length && (
        <Panel
          flush
          title="Largest tables"
          subtitle="By disk size including indexes; row counts are PostgreSQL's estimates"
        >
          <div className="overflow-x-auto">
            <table className="w-full min-w-[340px] text-sm">
              <thead className="bg-page/60 text-left text-[11px] uppercase tracking-wide text-ink-3">
                <tr>
                  <th className="px-5 py-2.5 font-medium">Table</th>
                  <th className="px-3 py-2.5 text-right font-medium">Rows</th>
                  <th className="px-3 py-2.5 text-right font-medium">Size</th>
                  <th
                    aria-label="Share of the largest table"
                    className="hidden w-1/3 px-5 py-2.5 font-medium sm:table-cell"
                  />
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {db.tables.map((t) => (
                  <tr key={t.name}>
                    <td className="px-5 py-2.5 font-mono text-[13px] text-ink">
                      {t.name}
                    </td>
                    <td className="px-3 py-2.5 text-right tabular-nums text-ink-2">
                      {t.rows.toLocaleString("en-IN")}
                    </td>
                    <td className="px-3 py-2.5 text-right tabular-nums text-ink">
                      {bytes(t.bytes)}
                    </td>
                    <td className="hidden px-5 py-2.5 sm:table-cell">
                      <span className="block h-1.5 overflow-hidden rounded-full bg-primary-light">
                        <span
                          className="block h-full rounded-full bg-brand"
                          style={{ width: `${pct(t.bytes, tableMax)}%` }}
                        />
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Panel>
      )}
    </div>
  );
}
