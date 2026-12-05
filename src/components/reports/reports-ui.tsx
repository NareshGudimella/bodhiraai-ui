"use client";

import Form from "next/form";
import Link from "next/link";
import { useParams, useSearchParams } from "next/navigation";
import { useState, type ReactNode } from "react";
import { PageSkeleton, usePageData } from "@/components/browser-page";
import { BarChart } from "@/components/charts/BarChart";
import { inputClass } from "@/components/form";
import { EmptyState, PageHero, Panel } from "@/components/kit";
import { Pagination, toParams } from "@/components/list-tools";
import { Select } from "@/components/select";
import { buttonClass, secondaryButtonClass } from "@/components/ui";
import type { PageMeta } from "@/lib/admin-api";
import { BROWSER_API_URL, accessToken } from "@/lib/browser-api";
import { paise } from "@/lib/money";

/**
 * not in legacy (2026-12-05): the Reports areas of the Super Admin and the institution admin (owner items 14
 * and 15). One pair of components draws every report from what the API sends (filters, columns, chart), so a
 * new report needs no page code. `apiBase` is /super/reports or /admin/reports, `base` the clean page URL.
 */
type Fmt = "text" | "int" | "pct" | "paise" | "date" | "hours" | "minutes";
type Col = { key: string; label: string; fmt?: Fmt };
type Filter = { name: string; label: string; type: string; options?: [string, string][]; min?: number; max?: number };
type Entry = { key: string; title: string; description: string; href?: string; dates: { days?: number; what?: string } | null; filters: Filter[] };
type Lookups = { institutions?: { id: number; name: string }[]; plans?: string[]; classes?: { id: number; name: string }[]; branches?: { id: number; name: string }[]; subjects?: { id: number; name: string }[] };
type Report = { summary: { label: string; value: number | string | null; fmt?: Fmt }[]; rows: Record<string, string | number | null>[] };
type ReportMeta = PageMeta & { title: string; columns: Col[]; chart: { title: string; x: string; y: string; fmt?: Fmt } | null; filters: Record<string, string> };

const th = "px-4 py-2 text-left text-[11px] font-semibold uppercase tracking-wide text-ink-3 whitespace-nowrap print:whitespace-normal print:px-2";
const td = "px-4 py-2.5 text-sm text-ink-2 whitespace-nowrap print:whitespace-normal print:px-2 print:py-1 print:text-xs";

function show(v: string | number | null | undefined, fmt: Fmt = "text") {
  if (v === null || v === undefined || v === "") return "—";
  if (fmt === "paise") return paise(Number(v));
  if (fmt === "pct") return `${Number(v).toLocaleString("en-IN")}%`;
  if (fmt === "int") return Number(v).toLocaleString("en-IN");
  if (fmt === "hours") return `${v} h`;
  if (fmt === "minutes") return `${Number(v).toLocaleString("en-IN")} min`;
  return String(v);
}

/** The report cards (/app/reports). */
export function ReportsCatalogue({ base, apiBase, audience }: { base: string; apiBase: string; audience: string }) {
  const { data, gate } = usePageData<Entry[]>(apiBase, {}, "the reports");
  return (
    <div className="space-y-6">
      <PageHero eyebrow={audience} icon="📊" title="Reports" subtitle="Pick a report, filter it, then download the CSV or print it." />
      {gate ??
        (data && (
          <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {data.map((r) => (
              <li key={r.key}>
                <Link href={r.href ?? `${base}/${r.key}`} className="block h-full rounded-2xl bg-card p-5 shadow-card ring-1 ring-line transition hover:bg-primary-light/40">
                  <h2 className="text-base font-semibold text-ink">{r.title}</h2>
                  <p className="mt-1 text-sm text-ink-2">{r.description}</p>
                  <span className="mt-3 inline-block text-sm font-medium text-brand">Open report →</span>
                </Link>
              </li>
            ))}
          </ul>
        ))}
    </div>
  );
}

const LOOKUP: Record<string, keyof Lookups> = { institution: "institutions", class: "classes", branch: "branches", subject: "subjects" };

function Field({ f, value, lookups }: { f: Filter; value: string; lookups: Lookups }) {
  const label = <span className="mb-1 block">{f.label}</span>;
  const cls = `${inputClass} py-1.5 text-sm`;
  const wrap = (c: ReactNode) => <label className="text-xs font-medium text-ink-2">{label}{c}</label>;
  const options: [string, string][] | null =
    f.type === "select" ? (f.options ?? []) :
    f.name === "plan" ? (lookups.plans ?? []).map((p) => [p, p] as [string, string]) :
    LOOKUP[f.type] ? ((lookups[LOOKUP[f.type]] as { id: number; name: string }[] | undefined) ?? []).map((o) => [String(o.id), o.name] as [string, string]) : null;
  if (options) {
    // "Group by" has no empty choice: the first option is its default.
    const grouping = f.name === "by" || f.name === "group";
    return wrap(
      <Select name={f.name} defaultValue={value || (grouping ? options[0]?.[0] : "")} className={cls}>
        {!grouping && <option value="">All</option>}
        {options.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
      </Select>,
    );
  }
  return wrap(<input name={f.name} type={f.type === "number" ? "number" : "text"} min={f.min} max={f.max} maxLength={40} defaultValue={value} className={cls} />);
}

/** The report named in the URL (/app/reports/<report>). */
export function ReportRoute({ base, apiBase }: { base: string; apiBase: string }) {
  const { report } = useParams<{ report: string }>();
  return <ReportView base={base} apiBase={apiBase} report={report} />;
}

/** One report: filters, summary, chart, table, CSV and print. */
export function ReportView({ base, apiBase, report }: { base: string; apiBase: string; report: string }) {
  const sp = useSearchParams();
  const catalogue = usePageData<Entry[]>(apiBase, {}, "the reports");
  const entry = catalogue.data?.find((r) => r.key === report && !r.href) ?? null;
  const keys = ["from", "to", "page", "per_page", ...(entry?.filters.map((f) => f.name) ?? [])];
  const params = toParams(Object.fromEntries(sp), keys);
  const res = usePageData<Report>(entry ? `${apiBase}/${report}` : null, Object.fromEntries(params), "this report");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const meta = res.meta as unknown as ReportMeta | null;

  if (catalogue.gate) return catalogue.gate;
  if (!entry) return <EmptyState icon="📊" title="Report not found" action={<Link href={base} className={secondaryButtonClass}>All reports</Link>} />;

  const csv = async () => {
    setBusy(true);
    setErr(null);
    try {
      const url = new URL(`${BROWSER_API_URL}${apiBase}/${report}.csv`, window.location.origin);
      // the applied range (the defaults too) so the file matches the screen
      for (const [k, v] of Object.entries({ ...(meta?.filters ?? {}), ...Object.fromEntries(params) })) if (v && k !== "page") url.searchParams.set(k, v);
      const r = await fetch(url, { headers: { Authorization: `Bearer ${await accessToken()}` } });
      if (!r.ok) throw new Error();
      const a = document.createElement("a");
      a.href = URL.createObjectURL(await r.blob());
      a.download = `${report}-report.csv`;
      a.click();
      URL.revokeObjectURL(a.href);
    } catch {
      setErr("Couldn't download the CSV. Try again.");
    } finally {
      setBusy(false);
    }
  };

  const applied = meta?.filters ?? {};
  const fields: Filter[] = [
    ...(entry.dates ? [{ name: "from", label: `${entry.dates.what ? `${entry.dates.what} f` : "F"}rom`, type: "date" }, { name: "to", label: `${entry.dates.what ? `${entry.dates.what} t` : "T"}o`, type: "date" }] : []),
    ...entry.filters,
    { name: "per_page", label: "Rows per page", type: "select", options: [["25", "25"], ["50", "50"], ["100", "100"]] },
  ];
  const chart = meta?.chart;
  const rows = res.data?.rows ?? [];
  const asBars = () => {
    const money = chart!.fmt === "paise";
    return rows.slice(0, 24).map((r) => {
      const name = String(r[chart!.x] ?? "—");
      return { label: name.length > 9 ? `${name.slice(0, 8)}…` : name, note: name, value: Number(r[chart!.y] ?? 0) / (money ? 100 : 1) };
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3 print:hidden">
        <PageHero eyebrow={<Link href={base} className="hover:underline">← All reports</Link>} icon="📊" title={entry.title} subtitle={entry.description} />
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={() => void csv()} disabled={busy || !res.data} className={secondaryButtonClass}>{busy ? "Preparing…" : "Download CSV"}</button>
          <button type="button" onClick={() => window.print()} disabled={!res.data} className={buttonClass}>Print</button>
        </div>
      </div>
      {err && <p role="alert" className="text-sm text-danger">{err}</p>}
      <Form action={base + "/" + report} key={JSON.stringify(applied)} className="flex flex-wrap items-end gap-3 rounded-2xl bg-card p-3 shadow-card ring-1 ring-line print:hidden">
        {fields.map((f) => (
          <Field key={f.name} f={f} value={params.get(f.name) ?? applied[f.name] ?? (f.name === "per_page" ? "25" : "")} lookups={((catalogue.meta as { lookups?: Lookups } | null)?.lookups) ?? {}} />
        ))}
        <button className={secondaryButtonClass}>Apply</button>
        <Link href={`${base}/${report}`} className="px-1 py-2 text-sm text-ink-3 hover:text-ink hover:underline">Reset</Link>
      </Form>

      {res.gate ??
        (res.data && meta && (
          <div className="print-area space-y-6">
            <div className="hidden print:block">
              <h1 className="text-xl font-semibold">{entry.title}</h1>
              <p className="text-xs">
                {Object.entries(applied).map(([k, v]) => `${k}: ${v}`).join(" · ")}
                {Object.keys(applied).length ? " · " : ""}Printed {new Date().toLocaleDateString("en-IN")} (dates are UTC)
              </p>
            </div>
            <dl className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
              {res.data.summary.map((s) => (
                <div key={s.label} className="rounded-xl bg-card px-4 py-3 shadow-card ring-1 ring-line">
                  <dt className="text-xs font-medium text-ink-3">{s.label}</dt>
                  <dd className="mt-1 break-words text-xl font-semibold tabular-nums text-ink">{show(s.value, s.fmt)}</dd>
                </div>
              ))}
            </dl>
            {chart && rows.length > 1 && (
              <Panel title={chart.title}>
                <BarChart bars={asBars()} label={chart.title} prefix={chart.fmt === "paise" ? "₹" : ""} max={chart.fmt === "pct" ? 100 : undefined} />
              </Panel>
            )}
            <Panel flush title="Rows" subtitle={`${meta.total.toLocaleString("en-IN")} ${meta.total === 1 ? "row" : "rows"}`}>
              {rows.length ? (
                <div className="overflow-x-auto print:overflow-visible">
                  <table className="w-full">
                    <thead className="border-b border-line bg-page">
                      <tr>{meta.columns.map((c) => <th key={c.key} className={`${th} ${c.fmt && c.fmt !== "text" && c.fmt !== "date" ? "text-right" : ""}`}>{c.label}</th>)}</tr>
                    </thead>
                    <tbody className="divide-y divide-line">
                      {rows.map((r, i) => (
                        <tr key={i}>
                          {meta.columns.map((c) => <td key={c.key} className={`${td} ${c.fmt && c.fmt !== "text" && c.fmt !== "date" ? "text-right tabular-nums" : ""}`}>{show(r[c.key], c.fmt)}</td>)}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <EmptyState icon="📊" title="No rows for these filters" hint="Widen the date range or clear a filter." />
              )}
            </Panel>
            {meta.last_page > 1 && (
              <div className="print:hidden">
                <Pagination base={`${base}/${report}`} params={params} page={meta.current_page} lastPage={meta.last_page} perPage={meta.per_page} total={meta.total} />
              </div>
            )}
          </div>
        ))}
      {!res.data && !res.gate && <PageSkeleton />}
    </div>
  );
}
