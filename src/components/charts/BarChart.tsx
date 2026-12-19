import { compact, full, niceMax } from "./scale";

export type Bar = { label: string; value: number; note?: string };

/** Vertical bars on a gridded axis. Hover a bar for its value (SVG title). `prefix` goes before every number (e.g. "₹"). */
export function BarChart({
  bars,
  label,
  prefix = "",
  color = "var(--primary-dark)",
  max: fixedMax,
}: {
  bars: Bar[];
  label: string;
  prefix?: string;
  color?: string;
  /** Fixed top of the axis (e.g. 100 for percentages); otherwise a nice value above the data. */
  max?: number;
}) {
  const W = 480;
  const H = 220;
  const m = { t: 12, r: 8, b: 28, l: 46 };
  const { max, step } = fixedMax ? { max: fixedMax, step: fixedMax / 4 } : niceMax(Math.max(0, ...bars.map((b) => b.value)));
  const iw = W - m.l - m.r;
  const ih = H - m.t - m.b;
  const slot = iw / Math.max(1, bars.length);
  const bw = Math.min(40, slot * 0.58);
  const y = (v: number) => m.t + ih - (v / max) * ih;
  const ticks = Array.from({ length: max / step + 1 }, (_, i) => i * step);
  const empty = bars.every((b) => b.value === 0);
  return (
    <div>
      <svg role="img" aria-label={`${label}. ${bars.map((b) => `${b.label}: ${prefix}${full(b.value)}`).join(", ")}`} viewBox={`0 0 ${W} ${H}`} className="h-auto w-full">
        {ticks.map((t) => (
          <g key={t}>
            <line x1={m.l} x2={W - m.r} y1={y(t)} y2={y(t)} stroke="var(--border)" strokeDasharray={t ? "3 4" : undefined} />
            <text x={m.l - 8} y={y(t)} dy="0.32em" textAnchor="end" fontSize="11" fill="var(--text-3)">{prefix}{compact(t)}</text>
          </g>
        ))}
        {bars.map((b, i) => {
          const cx = m.l + slot * i + slot / 2;
          const h = Math.max(b.value > 0 ? 2 : 0, ih - (y(b.value) - m.t));
          return (
            <g key={`${b.label}:${i}`} className="[&_rect]:transition-opacity hover:[&_rect]:opacity-80">
              <title>{`${b.label}: ${prefix}${full(b.value)}${b.note ? ` (${b.note})` : ""}`}</title>
              <rect x={cx - slot / 2} y={m.t} width={slot} height={ih} fill="transparent" />
              <rect x={cx - bw / 2} y={m.t + ih - h} width={bw} height={h} rx="4" fill={color} />
              <text x={cx} y={H - 9} textAnchor="middle" fontSize="11" fill="var(--text-3)">{b.label}</text>
            </g>
          );
        })}
        {empty && <text x={m.l + iw / 2} y={m.t + ih / 2} textAnchor="middle" fontSize="12" fill="var(--text-3)">Nothing collected in this period</text>}
      </svg>
      <div className="sr-only"><table>
        <caption>{label}</caption>
        <thead><tr><th>Period</th><th>Amount</th></tr></thead>
        <tbody>{bars.map((b, i) => <tr key={`${b.label}:${i}`}><td>{b.label}</td><td>{prefix}{b.value}</td></tr>)}</tbody>
      </table></div>
    </div>
  );
}
