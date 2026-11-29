import type { ReactNode } from "react";

/** Small presentational helpers shared by the /admin pages (not in legacy, 2026-11-29). Server-safe. */

export const plural = (n: number, one: string, many = `${one}s`) => `${n.toLocaleString("en-IN")} ${n === 1 ? one : many}`;

export const ICONS = {
  arrow: "M7.5 5l5 5-5 5",
  search: "M9 15A6 6 0 1 0 9 3a6 6 0 0 0 0 12Zm4.5-1.5L17 17",
  plus: "M10 4v12M4 10h12",
} as const;

export function Icon({ d, className = "size-4" }: { d: string; className?: string }) {
  return (
    <svg aria-hidden viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className={`shrink-0 ${className}`}>
      <path d={d} />
    </svg>
  );
}

/** The chevron at the end of a link row. */
export const RowArrow = () => <Icon d={ICONS.arrow} className="mt-1 size-4 text-ink-3 transition group-hover:translate-x-0.5 group-hover:text-ink" />;

/** Labelled percentage meter (0–100). Low values turn amber so a weak class stands out. */
export function Meter({ label, value, color }: { label: ReactNode; value: number; color?: string }) {
  const pct = Math.max(0, Math.min(100, Math.round(value)));
  return (
    <div className="min-w-0">
      <div className="mb-1 flex justify-between gap-2 text-xs">
        <span className="text-ink-2">{label}</span>
        <span className="font-medium tabular-nums text-ink">{pct}%</span>
      </div>
      <div role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} className="h-1.5 w-full overflow-hidden rounded-full bg-line/70">
        <div className={`h-full rounded-full ${color ? "" : pct < 40 ? "bg-warning" : "bg-primary-dark"}`} style={{ width: `${Math.max(pct, pct > 0 ? 2 : 0)}%`, background: color }} />
      </div>
    </div>
  );
}

/** Search box for a GET form: icon, the page's own hidden params passed as children. */
export const searchInputClass =
  "w-full rounded-lg border border-line bg-card py-2 pl-9 pr-3 text-sm text-ink outline-none transition placeholder:text-ink-3 focus:border-primary-dark focus:bg-card focus:ring-2 focus:ring-primary/40";

/** `rowClass` (kit) with the items centred: one-line rows. */
export const rowCenter = "group relative flex items-center gap-4 px-5 py-3 transition hover:bg-primary-light/40";
