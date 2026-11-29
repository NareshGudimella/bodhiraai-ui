import type { ReactNode } from "react";
import { Card } from "@/components/ui";
import { Sparkline } from "@/components/charts/Sparkline";

/** Presentational pieces of the /super dashboard. Server components only. */

export function Panel({ title, subtitle, action, children, className = "" }: { title: string; subtitle?: string; action?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <Card className={`flex flex-col ${className}`}>
      <header className="mb-4 flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 className="text-sm font-semibold tracking-tight text-ink">{title}</h2>
          {subtitle && <p className="mt-0.5 text-xs text-ink-3">{subtitle}</p>}
        </div>
        {action}
      </header>
      {children}
    </Card>
  );
}

/** "+12%" against the previous period; "New" when there was nothing before. */
export function TrendDelta({ current, previous }: { current: number; previous: number }) {
  if (current === 0 && previous === 0) return <span className="text-xs text-ink-3">No change</span>;
  const isNew = previous === 0;
  const pct = isNew ? 0 : Math.round(((current - previous) / previous) * 100);
  const up = current >= previous;
  const text = isNew ? "New" : `${up ? "+" : ""}${pct}%`;
  return (
    <span className={`inline-flex items-center gap-0.5 rounded-full px-1.5 py-0.5 text-xs font-semibold tabular-nums ${up ? "bg-success/10 text-success" : "bg-danger-light text-danger"}`}>
      <span aria-hidden>{up ? "▲" : "▼"}</span>
      {text}
      <span className="sr-only">{up ? "up" : "down"} compared with the previous 30 days</span>
    </span>
  );
}

export function Kpi({ label, value, hint, delta, spark, color }: {
  label: string;
  value: ReactNode;
  hint?: ReactNode;
  delta?: { current: number; previous: number };
  spark?: { values: number[]; label: string };
  color?: string;
}) {
  return (
    <Card className="p-4">
      <div className="flex items-start justify-between gap-2">
        <p className="text-xs font-medium text-ink-2">{label}</p>
        {delta && <TrendDelta {...delta} />}
      </div>
      <div className="mt-2 flex flex-wrap items-end justify-between gap-x-3 gap-y-2">
        <p className="text-2xl font-semibold leading-none tracking-tight text-ink tabular-nums">{value}</p>
        {spark && <Sparkline values={spark.values} label={spark.label} color={color} />}
      </div>
      {hint && <p className="mt-2 text-xs text-ink-3">{hint}</p>}
    </Card>
  );
}

export type Seg = { label: string; value: number; color: string };

/** One stacked bar with a legend: for two or three part splits. */
export function SplitBar({ title, segs }: { title: string; segs: Seg[] }) {
  const total = segs.reduce((n, s) => n + s.value, 0);
  return (
    <div>
      <div className="mb-1.5 flex items-baseline justify-between text-xs">
        <span className="font-medium text-ink">{title}</span>
        <span className="tabular-nums text-ink-3">{total.toLocaleString("en-IN")}</span>
      </div>
      <div
        role="img"
        aria-label={`${title}: ${segs.map((s) => `${s.label} ${s.value}`).join(", ")}`}
        className="flex h-2.5 w-full gap-0.5 overflow-hidden rounded-full bg-line/60"
      >
        {total > 0 &&
          segs.filter((s) => s.value > 0).map((s) => (
            <span key={s.label} title={`${s.label}: ${s.value}`} style={{ width: `${(s.value / total) * 100}%`, background: s.color }} />
          ))}
      </div>
      <ul className="mt-1.5 flex flex-wrap gap-x-4 gap-y-0.5 text-xs text-ink-2">
        {segs.map((s) => (
          <li key={s.label} className="flex items-center gap-1.5">
            <span className="size-2 rounded-sm" style={{ background: s.color }} aria-hidden />
            {s.label} <span className="font-medium tabular-nums text-ink">{s.value.toLocaleString("en-IN")}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** Horizontal meter with a label row. `tone` flips to warning/danger when `value` is high. */
export function Meter({ label, value, max, suffix = "" }: { label: string; value: number; max: number; suffix?: string }) {
  const pct = max > 0 ? Math.min(100, Math.round((value / max) * 100)) : 0;
  const color = pct >= 100 ? "bg-danger" : pct >= 90 ? "bg-warning" : "bg-primary-dark";
  return (
    <div>
      <div className="mb-1 flex justify-between text-xs">
        <span className="text-ink-2">{label}</span>
        <span className="tabular-nums text-ink">{value.toLocaleString("en-IN")}{suffix}</span>
      </div>
      <div role="progressbar" aria-label={label} aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} className="h-1.5 w-full overflow-hidden rounded-full bg-line/70">
        <div className={`h-full rounded-full ${color}`} style={{ width: `${Math.max(pct, value > 0 ? 2 : 0)}%` }} />
      </div>
    </div>
  );
}

/** "3h ago", "2d ago": from an ISO timestamp. */
export function ago(iso: string | null): string {
  if (!iso) return "";
  const s = Math.max(0, (Date.now() - new Date(iso).getTime()) / 1000);
  if (s < 3600) return `${Math.max(1, Math.round(s / 60))}m ago`;
  if (s < 86400) return `${Math.round(s / 3600)}h ago`;
  if (s < 86400 * 45) return `${Math.round(s / 86400)}d ago`;
  return new Date(iso).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
}

export const actionClass =
  "inline-flex items-center gap-1.5 rounded-lg border border-line bg-card px-3 py-2 text-sm font-medium text-ink-2 shadow-xs transition hover:bg-primary-light hover:text-ink";
