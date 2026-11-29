import { CHART_COLORS, full } from "./scale";

export type Slice = { label: string; value: number; color?: string };

/** Donut with a centre total and a legend. Hover a slice for its value (SVG title). */
export function Donut({
  slices,
  label,
  centerLabel = "Total",
  size = 148,
}: {
  slices: Slice[];
  label: string;
  centerLabel?: string;
  size?: number;
}) {
  const data = slices.filter((s) => s.value > 0).map((s, i) => ({ ...s, color: s.color ?? CHART_COLORS[i % CHART_COLORS.length] }));
  const total = data.reduce((n, s) => n + s.value, 0);
  const stroke = 20;
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const starts = data.map((_, i) => data.slice(0, i).reduce((n, s) => n + (s.value / total) * c, 0));
  const summary = data.map((s) => `${s.label} ${s.value} (${Math.round((s.value / total) * 100)}%)`).join(", ");
  return (
    <div className="my-auto flex flex-wrap items-center gap-x-6 gap-y-4">
      <div className="relative shrink-0" style={{ width: size, height: size }}>
        <svg role="img" aria-label={`${label}: ${total ? summary : "no data"}`} viewBox={`0 0 ${size} ${size}`} width={size} height={size} className="-rotate-90">
          <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--border)" strokeWidth={stroke} opacity={0.6} />
          {data.map((s, i) => {
            const len = (s.value / total) * c;
            // 1.5px gap between slices, but never collapse a thin one
            const dash = `${Math.max(len - (data.length > 1 ? 1.5 : 0), 0.5)} ${c}`;
            return (
              <circle key={s.label} cx={size / 2} cy={size / 2} r={r} fill="none" stroke={s.color} strokeWidth={stroke} strokeDasharray={dash} strokeDashoffset={-starts[i]}>
                <title>{`${s.label}: ${full(s.value)} (${Math.round((s.value / total) * 100)}%)`}</title>
              </circle>
            );
          })}
        </svg>
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center" aria-hidden>
          <span className="text-2xl font-semibold leading-none tracking-tight text-ink tabular-nums">{full(total)}</span>
          <span className="mt-1 text-[11px] text-ink-3">{centerLabel}</span>
        </div>
      </div>
      <ul className="min-w-0 flex-1 basis-32 space-y-1.5 text-sm" aria-label={`${label} legend`}>
        {data.map((s) => (
          <li key={s.label} className="flex items-center gap-2">
            <span className="size-2.5 shrink-0 rounded-sm" style={{ background: s.color }} aria-hidden />
            <span className="min-w-0 flex-1 truncate text-ink-2">{s.label}</span>
            <span className="font-medium tabular-nums text-ink">{full(s.value)}</span>
            <span className="w-9 text-right text-xs tabular-nums text-ink-3">{Math.round((s.value / total) * 100)}%</span>
          </li>
        ))}
        {!data.length && <li className="text-ink-3">No data yet</li>}
      </ul>
      <div className="sr-only"><table>
        <caption>{label}</caption>
        <thead><tr><th>Segment</th><th>Count</th></tr></thead>
        <tbody>{data.map((s) => <tr key={s.label}><td>{s.label}</td><td>{s.value}</td></tr>)}</tbody>
      </table></div>
    </div>
  );
}
