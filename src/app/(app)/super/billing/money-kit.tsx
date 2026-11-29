import Form from "next/form";
import Link from "next/link";
import type { ReactNode } from "react";
import { Segmented } from "@/components/kit";
import { L } from "@/lib/input-limits";
import { mjY } from "@/lib/money";
import { daysUntil } from "../institutions/institution-parts";

/** Local pieces shared by the money pages (billing, subscriptions, invoices). not in legacy: presentation only. */

export const plural = (n: number, one: string, many = `${one}s`) => `${n.toLocaleString("en-IN")} ${n === 1 ? one : many}`;
export const cap = (s: string) => (s ? s.charAt(0).toUpperCase() + s.slice(1).replace(/_/g, " ") : s);

/** paid/active → success, pending/trialing/past due → warning, failed → danger, the rest neutral. */
export const statusTone = (s: string) =>
  (["paid", "active"].includes(s) ? "success" : ["pending", "trialing", "past_due"].includes(s) ? "warning" : s === "failed" ? "danger" : "neutral") as
    "success" | "warning" | "danger" | "neutral";

export const Icon = ({ d, className = "size-4" }: { d: string; className?: string }) => (
  <svg aria-hidden viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className={`shrink-0 ${className}`}>
    <path d={d} />
  </svg>
);
export const SEARCH = "M9 15A6 6 0 1 0 9 3a6 6 0 0 0 0 12Zm4.5-1.5L17 17";

/** "in 5 days", "today", "3 days ago". */
export const relDays = (n: number) => (n === 0 ? "today" : n > 0 ? `in ${plural(n, "day")}` : `${plural(-n, "day")} ago`);

/**
 * A date with its label and how far away it is: amber within `soon` days, red once past
 * (`quiet` keeps it grey, for things that ended on purpose).
 */
export function Due({ date, ahead, behind, soon = 7, quiet = false }: { date: string | null; ahead: string; behind: string; soon?: number; quiet?: boolean }) {
  if (!date) return <span className="text-sm text-ink-3">—</span>;
  const n = daysUntil(date);
  const tone = quiet ? "text-ink-3" : n < 0 ? "text-danger" : n <= soon ? "text-warning" : "text-ink-3";
  return (
    <span className="block min-w-0 leading-tight">
      <span className="block text-[11px] text-ink-3">{n < 0 ? behind : ahead}</span>
      <span className="block text-sm tabular-nums text-ink">{mjY(date)}</span>
      <span className={`block text-[11px] font-medium ${tone}`}>{relDays(n)}</span>
    </span>
  );
}

/** Column labels above a list whose rows become a grid at `lg` (`cols` = the same grid-template class). */
export function ListHead({ cols, labels }: { cols: string; labels: [string, string?][] }) {
  return (
    <div aria-hidden className={`hidden gap-6 border-b border-line bg-page/40 px-5 py-2.5 text-[11px] font-semibold uppercase tracking-wide text-ink-3 lg:grid ${cols}`}>
      {labels.map(([l, cls = ""], i) => <span key={i} className={cls}>{l}</span>)}
    </div>
  );
}

/**
 * Status tabs + search for a paginated list, all in the URL (`status`, `q`; a change drops `page`).
 * `counts` per status come from the API's own totals for the same search. No `placeholder`, no search box.
 */
export function StatusToolbar({ base, statuses, status, q, counts, all, placeholder, shown }: {
  base: string; statuses: [string, string][]; status: string; q: string; counts: Record<string, number>; all: number; placeholder?: string; shown: ReactNode;
}) {
  const href = (s: string) => {
    const p = new URLSearchParams({ ...(s && { status: s }), ...(q && { q }) });
    return `${base}${p.size ? `?${p}` : ""}`;
  };
  return (
    <div className="space-y-3 rounded-2xl bg-card p-3 shadow-card ring-1 ring-line">
      <div className="flex flex-wrap items-center gap-2">
        {placeholder ? <Form action={base} role="search" className="relative min-w-52 flex-1">
          {status && <input type="hidden" name="status" value={status} />}
          <Icon d={SEARCH} className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-ink-3" />
          <input
            type="search" name="q" defaultValue={q} maxLength={L.search} placeholder={placeholder} aria-label="Search"
            className="w-full rounded-lg border border-line bg-card py-2 pl-9 pr-3 text-sm text-ink outline-none transition placeholder:text-ink-3 focus:border-primary-dark focus:bg-card focus:ring-2 focus:ring-primary/40"
          />
        </Form> : null}
        <div className="max-w-full overflow-x-auto">
          <Segmented label="Status" items={[["", "All"] as [string, string], ...statuses].map(([v, label]) => ({
            key: v || "all", href: href(v), on: status === v, label, count: v ? counts[v] ?? 0 : all,
          }))} />
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-2 text-xs text-ink-3">
        <span>{shown}</span>
        {q && (
          <Link href={status ? `${base}?${new URLSearchParams({ status })}` : base} aria-label={`Remove search ${q}`}
            className="inline-flex items-center gap-1 rounded-full bg-primary-light px-2 py-0.5 font-medium text-ink-2 ring-1 ring-inset ring-line hover:bg-primary/30">
            “{q}” <span aria-hidden>×</span>
          </Link>
        )}
      </div>
    </div>
  );
}
