import Form from "next/form";
import type { ReactNode } from "react";
import { L } from "@/lib/input-limits";

/**
 * not in legacy layout: small pieces shared by the redesigned super lists (institutions, users, staff,
 * individual students, enquiries). Server-safe.
 */

export const plural = (n: number, one: string, many = `${one}s`) => `${n.toLocaleString("en-IN")} ${n === 1 ? one : many}`;

/** `meta.total` of a list call made only to count (per_page=1), keeping the given filters. */
export const countOf = (list: (p: URLSearchParams) => Promise<{ meta: { total: number } }>, base: URLSearchParams, set: Record<string, string>) => {
  const p = new URLSearchParams(base);
  p.delete("page");
  for (const [k, v] of Object.entries(set)) {
    if (v) p.set(k, v);
    else p.delete(k);
  }
  p.set("per_page", "1");
  return list(p).then((r) => r.meta.total);
};

/** Link to the list with `next` merged into the current filters (blank values drop out, page resets). */
export const hrefWith = (base: string, params: URLSearchParams, next: Record<string, string>) => {
  const p = new URLSearchParams(params);
  p.delete("page");
  for (const [k, v] of Object.entries(next)) {
    if (v) p.set(k, v);
    else p.delete(k);
  }
  return `${base}${p.size ? `?${p}` : ""}`;
};

const SEARCH = "M9 15A6 6 0 1 0 9 3a6 6 0 0 0 0 12Zm4.5-1.5L17 17";

/** Search box (GET form) that keeps the other filters as hidden fields; `children` adds more controls. */
export function SearchForm({ action, value, placeholder, label, keep = {}, children }: {
  action: string; value: string; placeholder: string; label: string; keep?: Record<string, string>; children?: ReactNode;
}) {
  return (
    <Form action={action} role="search" className="flex min-w-52 flex-1 flex-wrap items-center gap-2">
      {Object.entries(keep).map(([k, v]) => v && <input key={k} type="hidden" name={k} value={v} />)}
      <span className="relative min-w-52 flex-1">
        <svg aria-hidden viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-ink-3">
          <path d={SEARCH} />
        </svg>
        <input
          type="search" name="q" defaultValue={value} maxLength={L.search} placeholder={placeholder} aria-label={label}
          className="w-full rounded-lg border border-line bg-card py-2 pl-9 pr-3 text-sm text-ink outline-none transition placeholder:text-ink-3 focus:border-primary-dark focus:bg-card focus:ring-2 focus:ring-primary/40"
        />
      </span>
      {children}
    </Form>
  );
}

/** Toolbar surface above a list (not sticky on small screens). */
export function Toolbar({ children, summary }: { children: ReactNode; summary?: ReactNode }) {
  return (
    <div className="space-y-3 rounded-2xl bg-card p-3 shadow-card ring-1 ring-line">
      <div className="flex flex-wrap items-center gap-2 [&>nav]:max-w-full">{children}</div>
      {summary && <div className="flex flex-wrap items-center gap-2 px-0.5 text-xs text-ink-3">{summary}</div>}
    </div>
  );
}

/** Initials tile for a person or institution. */
export function Initials({ name, className = "size-10 text-sm" }: { name: string; className?: string }) {
  const ini = name.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]!.toUpperCase()).join("") || "?";
  return <span aria-hidden className={`grid shrink-0 place-items-center rounded-xl bg-primary-light font-semibold text-brand ring-1 ring-line ${className}`}>{ini}</span>;
}

export const ARROW = (
  <svg aria-hidden viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="mt-0.5 size-4 shrink-0 text-ink-3 transition group-hover:translate-x-0.5 group-hover:text-ink">
    <path d="M7.5 5l5 5-5 5" />
  </svg>
);

export const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/** Title block of a create page (eyebrow, title, one line of help). */
export function FormHeader({ eyebrow, title, subtitle }: { eyebrow: string; title: string; subtitle: string }) {
  return (
    <header>
      <p className="text-xs font-semibold uppercase tracking-[0.14em] text-ink-3">{eyebrow}</p>
      <h1 className="mt-1 text-2xl font-semibold tracking-tight text-ink sm:text-[28px]">{title}</h1>
      <p className="mt-1 text-sm text-ink-2">{subtitle}</p>
    </header>
  );
}
