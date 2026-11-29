"use client";

import { useEffect, useId, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import { compact, full, niceMax, smoothPath } from "./scale";

export type AreaSeries = { key: string; label: string; color: string; values: number[] };

/**
 * Multi-series activity chart: smooth lines or stacked daily bars, a 7/14/30-day range,
 * a series toggle, per-series summary (total, daily average, peak day) and a hover/keyboard tooltip.
 * Drawn at the container's real pixel width, so text stays readable on phones.
 * The data is also in a screen-reader-only table.
 */
export function AreaChart({
  labels,
  series,
  label,
  defaultActive,
  height = 280,
}: {
  labels: string[];
  series: AreaSeries[];
  label: string;
  defaultActive?: string[];
  height?: number;
}) {
  const uid = useId();
  const box = useRef<HTMLDivElement>(null);
  const [w, setW] = useState(720);
  const [on, setOn] = useState<string[]>(defaultActive ?? series.map((s) => s.key));
  const [hover, setHover] = useState<number | null>(null);
  // Bars by default: daily counts are easier to read as bars than as a curve.
  const [mode, setMode] = useState<"lines" | "bars">("bars");
  const [days, setDays] = useState(labels.length);

  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setW(Math.max(260, Math.round(e.contentRect.width))));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const from = Math.max(0, labels.length - days);
  const labelsR = labels.slice(from);
  const seriesR = series.map((s) => ({ ...s, values: s.values.slice(from) }));
  const shown = seriesR.filter((s) => on.includes(s.key));
  const stacked = labelsR.map((_, i) => shown.reduce((a, s) => a + s.values[i], 0));
  const m = { t: 12, r: 12, b: 28, l: 40 };
  const iw = w - m.l - m.r;
  const ih = height - m.t - m.b;
  const n = labelsR.length;
  const { max, step } = niceMax(Math.max(0, ...(mode === "bars" ? stacked : shown.flatMap((s) => s.values))));
  // Bars sit in day slots; lines run edge to edge.
  const slot = iw / Math.max(1, n);
  const x = (i: number) => (mode === "bars" ? m.l + slot * (i + 0.5) : m.l + (n < 2 ? iw / 2 : (i / (n - 1)) * iw));
  const y = (v: number) => m.t + ih - (v / max) * ih;
  const ticks = Array.from({ length: max / step + 1 }, (_, i) => i * step);
  const every = Math.ceil(n / Math.max(2, Math.floor(iw / 84)));
  const empty = shown.every((s) => s.values.every((v) => v === 0));

  const at = (e: PointerEvent<SVGRectElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    const f = (e.clientX - r.left) / r.width;
    const i = mode === "bars" ? Math.floor(f * n) : Math.round(f * (n - 1));
    setHover(Math.max(0, Math.min(n - 1, i)));
  };
  const key = (e: KeyboardEvent) => {
    if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
      e.preventDefault();
      setHover((h) => Math.max(0, Math.min(n - 1, (h ?? (e.key === "ArrowLeft" ? n : -1)) + (e.key === "ArrowLeft" ? -1 : 1))));
    } else if (e.key === "Escape") setHover(null);
  };
  const toggle = (k: string) => setOn((cur) => (cur.includes(k) ? (cur.length > 1 ? cur.filter((c) => c !== k) : cur) : [...cur, k]));
  const tipLeft = hover === null ? 0 : Math.min(Math.max(x(hover), 90), w - 90);

  return (
    <div>
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <Segmented label="Range" value={String(days)} onChange={(v) => { setDays(Number(v)); setHover(null); }}
          options={[7, 14, labels.length].filter((d, i, a) => d <= labels.length && a.indexOf(d) === i).map((d) => ({ value: String(d), label: `${d}d` }))} />
        <Segmented label="Chart type" value={mode} onChange={(v) => { setMode(v as "lines" | "bars"); setHover(null); }}
          options={[{ value: "lines", label: "Lines" }, { value: "bars", label: "Bars" }]} />
      </div>
      <div className="mb-3 flex flex-wrap gap-2" role="group" aria-label="Series shown in the chart">
        {series.map((s) => {
          const active = on.includes(s.key);
          const vals = s.values.slice(from);
          return (
            <button
              key={s.key}
              type="button"
              aria-pressed={active}
              onClick={() => toggle(s.key)}
              className={`inline-flex items-center gap-2 rounded-full px-3 py-1 text-xs font-medium ring-1 ring-inset transition ${active ? "bg-primary-light text-ink ring-primary" : "bg-card text-ink-3 ring-line hover:text-ink"}`}
            >
              <span className="size-2.5 rounded-full" style={{ background: active ? s.color : "transparent", boxShadow: `inset 0 0 0 1.5px ${s.color}` }} aria-hidden />
              {s.label}
              <span className="tabular-nums text-ink-3">{full(vals.reduce((a, b) => a + b, 0))}</span>
            </button>
          );
        })}
      </div>
      <div ref={box} className="relative" style={{ height }}>
        <svg
          role="img"
          aria-label={`${label}. ${shown.map((s) => `${s.label}: ${full(s.values.reduce((a, b) => a + b, 0))} in total, peak ${Math.max(0, ...s.values)} a day`).join("; ")}.`}
          width={w}
          height={height}
          className="block select-none"
        >
          <defs>
            {series.map((s) => (
              <linearGradient key={s.key} id={`${uid}-${s.key}`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0" stopColor={s.color} stopOpacity="0.26" />
                <stop offset="1" stopColor={s.color} stopOpacity="0.02" />
              </linearGradient>
            ))}
          </defs>
          {ticks.map((t) => (
            <g key={t}>
              <line x1={m.l} x2={w - m.r} y1={y(t)} y2={y(t)} stroke="var(--border)" strokeDasharray={t ? "3 4" : undefined} />
              <text x={m.l - 8} y={y(t)} dy="0.32em" textAnchor="end" fontSize="11" fill="var(--text-3)">{compact(t)}</text>
            </g>
          ))}
          {labelsR.map((l, i) =>
            i % every === (n - 1) % every ? (
              <text key={l + i} x={x(i)} y={height - 8} textAnchor={i === 0 ? "start" : i === n - 1 ? "end" : "middle"} fontSize="11" fill="var(--text-3)">{l}</text>
            ) : null,
          )}
          {hover !== null && (
            <rect x={x(hover) - slot / 2} y={m.t} width={slot} height={ih} fill="var(--text-3)" opacity="0.07" pointerEvents="none" />
          )}
          {mode === "lines"
            ? shown.filter((s) => s.values.some((v) => v > 0)).map((s) => {
                const line = smoothPath(s.values.map((v, i) => [x(i), y(v)]));
                return (
                  <g key={s.key}>
                    <path d={`${line} L${x(n - 1)} ${y(0)} L${x(0)} ${y(0)} Z`} fill={`url(#${uid}-${s.key})`} />
                    <path d={line} fill="none" stroke={s.color} strokeWidth="2.25" strokeLinejoin="round" strokeLinecap="round" />
                    {n <= 31 &&
                      s.values.map((v, i) => (v > 0 ? <circle key={i} cx={x(i)} cy={y(v)} r="2.75" fill="var(--card)" stroke={s.color} strokeWidth="1.75" /> : null))}
                  </g>
                );
              })
            : labelsR.map((_, i) => {
                const bw = Math.max(2, Math.min(28, slot * 0.62));
                let acc = 0;
                return (
                  <g key={i}>
                    {shown.map((s, k) => {
                      const v = s.values[i];
                      if (!v) return null;
                      const top = y(acc + v), bottom = y(acc);
                      acc += v;
                      const last = shown.slice(k + 1).every((o) => !o.values[i]);
                      return <rect key={s.key} x={x(i) - bw / 2} y={top} width={bw} height={Math.max(1, bottom - top)} rx={last ? 3 : 0} fill={s.color} opacity={hover === null || hover === i ? 1 : 0.55} />;
                    })}
                  </g>
                );
              })}
          {hover !== null && (
            <g pointerEvents="none">
              <line x1={x(hover)} x2={x(hover)} y1={m.t} y2={m.t + ih} stroke="var(--text-3)" strokeDasharray="2 3" />
              {mode === "lines" && shown.map((s) => <circle key={s.key} cx={x(hover)} cy={y(s.values[hover])} r="4.5" fill="var(--card)" stroke={s.color} strokeWidth="2.25" />)}
            </g>
          )}
          <rect
            x={m.l}
            y={m.t}
            width={iw}
            height={ih}
            fill="transparent"
            tabIndex={0}
            aria-label={`${label}: use the left and right arrow keys to read each day`}
            onPointerMove={at}
            onPointerDown={at}
            onPointerLeave={() => setHover(null)}
            onKeyDown={key}
            onBlur={() => setHover(null)}
            className="outline-none focus-visible:[stroke:var(--primary-dark)] focus-visible:[stroke-width:2]"
          />
        </svg>
        {empty && <p className="pointer-events-none absolute inset-x-0 top-1/2 -translate-y-1/2 text-center text-sm text-ink-3">No activity recorded for this selection in the last {labels.length - from} days</p>}
        {hover !== null && (
          <div className="pointer-events-none absolute top-2 z-10 w-44 -translate-x-1/2 rounded-lg bg-brand px-3 py-2 text-xs text-on-brand shadow-lg" style={{ left: tipLeft }} role="status">
            <p className="mb-1 font-semibold">{labelsR[hover]}</p>
            {shown.map((s) => (
              <p key={s.key} className="flex items-center justify-between gap-2">
                <span className="flex items-center gap-1.5"><span className="size-2 rounded-full bg-white" style={{ boxShadow: `0 0 0 2px ${s.color}` }} aria-hidden />{s.label}</span>
                <span className="font-semibold tabular-nums">{full(s.values[hover])}</span>
              </p>
            ))}
            {mode === "bars" && shown.length > 1 && (
              <p className="mt-1 flex justify-between border-t border-white/20 pt-1 font-semibold"><span>Total</span><span className="tabular-nums">{full(stacked[hover])}</span></p>
            )}
          </div>
        )}
      </div>
      <dl className="mt-4 grid grid-cols-2 gap-3 border-t border-line pt-4 sm:grid-cols-4">
        {shown.map((s) => {
          const total = s.values.reduce((a, b) => a + b, 0);
          const peak = Math.max(0, ...s.values);
          const peakDay = peak > 0 ? labelsR[s.values.indexOf(peak)] : "—";
          return (
            <div key={s.key} className="min-w-0">
              <dt className="flex items-center gap-1.5 truncate text-xs text-ink-3"><span className="size-2 shrink-0 rounded-full" style={{ background: s.color }} aria-hidden />{s.label}</dt>
              <dd className="mt-0.5 text-lg font-semibold tabular-nums text-ink">{full(total)}</dd>
              <dd className="text-xs text-ink-3">{(total / Math.max(1, n)).toFixed(1)}/day · peak {peak ? `${full(peak)} on ${peakDay}` : "—"}</dd>
            </div>
          );
        })}
      </dl>
      <div className="sr-only"><table>
        <caption>{label}</caption>
        <thead><tr><th>Day</th>{series.map((s) => <th key={s.key}>{s.label}</th>)}</tr></thead>
        <tbody>{labels.map((l, i) => <tr key={l + i}><td>{l}</td>{series.map((s) => <td key={s.key}>{s.values[i]}</td>)}</tr>)}</tbody>
      </table></div>
    </div>
  );
}

/** A small single-choice button group (range, chart type). */
function Segmented({ label, value, options, onChange }: { label: string; value: string; options: { value: string; label: string }[]; onChange: (v: string) => void }) {
  return (
    <div role="group" aria-label={label} className="inline-flex rounded-lg bg-page p-0.5 ring-1 ring-inset ring-line">
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          aria-pressed={value === o.value}
          onClick={() => onChange(o.value)}
          className={`rounded-md px-2.5 py-1 text-xs font-medium transition ${value === o.value ? "bg-card text-ink shadow-sm" : "text-ink-3 hover:text-ink"}`}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}
