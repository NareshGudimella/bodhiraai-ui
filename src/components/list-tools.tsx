import { Select } from "@/components/select";
import Form from "next/form";
import Link from "next/link";
import type { ReactNode } from "react";
import { inputClass } from "@/components/form";
import { secondaryButtonClass } from "@/components/ui";
import { L } from "@/lib/input-limits";

/** GET filter form: submits as search params with a client-side navigation. */
export function FilterBar({ action, children }: { action: string; children: ReactNode }) {
  return (
    <Form action={action} className="mb-4 flex flex-wrap items-end gap-3 rounded-card bg-card p-3 shadow-card ring-1 ring-line">
      {children}
      <button className={secondaryButtonClass}>Apply</button>
      <Link href={action} className="px-1 py-2 text-sm text-ink-3 hover:text-ink hover:underline">Reset</Link>
    </Form>
  );
}

/** Search box: `maxLength` is the API's cap (120 for `q`, 200 for any other query value). */
export function FilterInput({ name, label, defaultValue, placeholder, maxLength = L.search }: { name: string; label: string; defaultValue?: string; placeholder?: string; maxLength?: number }) {
  return (
    <label className="text-xs font-medium text-ink-2">
      <span className="mb-1 block">{label}</span>
      <input name={name} maxLength={maxLength} defaultValue={defaultValue} placeholder={placeholder} className={`${inputClass} py-1.5 text-sm`} />
    </label>
  );
}

export function FilterSelect({ name, label, defaultValue, options }: { name: string; label: string; defaultValue?: string; options: [string, string][] }) {
  return (
    <label className="text-xs font-medium text-ink-2">
      <span className="mb-1 block">{label}</span>
      <Select name={name} defaultValue={defaultValue ?? ""} className={`${inputClass} py-1.5 text-sm`}>
        <option value="">All</option>
        {options.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
      </Select>
    </label>
  );
}

/** Prev/next links keeping the other search params. */
/** Page numbers to show: first, last, and the current one with its neighbours; null marks a gap. */
export function pageWindow(page: number, last: number): (number | null)[] {
  const want = new Set([1, last, page - 1, page, page + 1].filter((p) => p >= 1 && p <= last));
  const out: (number | null)[] = [];
  [...want].sort((a, b) => a - b).forEach((p, i, a) => {
    if (i && p - a[i - 1] > 1) out.push(p - a[i - 1] === 2 ? p - 1 : null);
    out.push(p);
  });
  return out;
}

/**
 * Pager under a paginated list (2026-11-29: numbered, with "Showing a–b of n"). Every link keeps the
 * other search params (filters, search). Without `perPage` it shows the page number instead of a row range.
 */
export function Pagination({ base, params, page, lastPage, total, perPage }: { base: string; params: URLSearchParams; page: number; lastPage: number; total: number; perPage?: number }) {
  const href = (p: number) => {
    const q = new URLSearchParams(params);
    if (p > 1) q.set("page", String(p));
    else q.delete("page");
    return q.size ? `${base}?${q}` : base;
  };
  const from = perPage && total ? (page - 1) * perPage + 1 : 0;
  const to = perPage ? Math.min(total, page * perPage) : 0;
  const btn = "grid h-8 min-w-8 place-items-center rounded-lg px-2 text-sm tabular-nums transition";
  const arrow = (to: number, label: string, d: string, on: boolean) =>
    on ? (
      <Link href={href(to)} aria-label={label} className={`${btn} text-ink-2 ring-1 ring-inset ring-line hover:bg-primary-light hover:text-ink`}>
        <svg aria-hidden viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="size-4"><path d={d} /></svg>
      </Link>
    ) : (
      <span aria-hidden className={`${btn} text-ink-3/50 ring-1 ring-inset ring-line`}>
        <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="size-4"><path d={d} /></svg>
      </span>
    );
  return (
    <nav aria-label="Pages" className="mt-4 flex flex-wrap items-center justify-between gap-3 text-sm text-ink-3">
      <p className="tabular-nums">
        {perPage ? (
          <>Showing <b className="font-semibold text-ink">{from.toLocaleString("en-IN")}–{to.toLocaleString("en-IN")}</b> of <b className="font-semibold text-ink">{total.toLocaleString("en-IN")}</b></>
        ) : (
          <>Page <b className="font-semibold text-ink">{page}</b> of {lastPage} · {total.toLocaleString("en-IN")} results</>
        )}
      </p>
      <div className="flex items-center gap-1">
        {arrow(page - 1, "Previous page", "M12 5l-5 5 5 5", page > 1)}
        {pageWindow(page, lastPage).map((p, i) =>
          p === null ? (
            <span key={`gap-${i}`} aria-hidden className="px-1 text-ink-3">…</span>
          ) : (
            <Link
              key={p}
              href={href(p)}
              aria-label={`Page ${p}`}
              aria-current={p === page ? "page" : undefined}
              className={`${btn} ${p === page ? "bg-brand font-semibold text-on-brand" : "text-ink-2 hover:bg-primary-light hover:text-ink"}`}
            >
              {p}
            </Link>
          ),
        )}
        {arrow(page + 1, "Next page", "M8 5l5 5-5 5", page < lastPage)}
      </div>
    </nav>
  );
}

/** Search field for a list's GET form (name `q`): icon, focus ring and, with a query, a clear link. */
export function SearchField({ value, placeholder, label, clearHref, name = "q" }: { value: string; placeholder: string; label: string; clearHref?: string; name?: string }) {
  return (
    <span className="relative min-w-52 flex-1">
      <svg aria-hidden viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-ink-3">
        <path d="M9 15A6 6 0 1 0 9 3a6 6 0 0 0 0 12Zm4.5-1.5L17 17" />
      </svg>
      <input
        type="search" name={name} defaultValue={value} maxLength={L.search} placeholder={placeholder} aria-label={label}
        className="h-9 w-full rounded-lg border border-line bg-card pl-9 pr-9 text-sm text-ink shadow-xs outline-none transition placeholder:text-ink-3 hover:border-ink-3/40 focus:border-brand/40 focus:ring-4 focus:ring-brand/10 [&::-webkit-search-cancel-button]:hidden"
      />
      {value && clearHref !== undefined && (
        <Link href={clearHref} aria-label="Clear search" className="absolute right-2 top-1/2 grid size-6 -translate-y-1/2 place-items-center rounded-md text-ink-3 transition hover:bg-primary-light hover:text-ink">
          <svg aria-hidden viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" className="size-3.5"><path d="M6 6l8 8M14 6l-8 8" /></svg>
        </Link>
      )}
    </span>
  );
}

/** Search params from a page's searchParams object (first value of each). */
export function toParams(sp: Record<string, string | string[] | undefined>, keys: string[]) {
  const q = new URLSearchParams();
  for (const k of keys) {
    const v = sp[k];
    const s = Array.isArray(v) ? v[0] : v;
    if (s) q.set(k, s);
  }
  return q;
}
