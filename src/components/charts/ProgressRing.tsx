/** Gauge for a 0-100 value; `null` shows "n/a" (nothing measured yet). */
export function ProgressRing({
  value,
  label,
  caption,
  color = "var(--primary-dark)",
  size = 92,
}: {
  value: number | null;
  label: string;
  caption?: string;
  color?: string;
  size?: number;
}) {
  const stroke = 9;
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const pct = value === null ? 0 : Math.max(0, Math.min(100, value));
  const text = value === null ? "n/a" : `${Math.round(pct)}%`;
  return (
    <figure className="flex flex-col items-center text-center">
      <div className="relative" style={{ width: size, height: size }}>
        <svg role="img" aria-label={`${label}: ${value === null ? "no data yet" : `${Math.round(pct)} percent`}`} viewBox={`0 0 ${size} ${size}`} width={size} height={size} className="-rotate-90">
          <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--border)" strokeWidth={stroke} opacity={0.7} />
          {pct > 0 && (
            <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={color} strokeWidth={stroke} strokeLinecap="round" strokeDasharray={`${(pct / 100) * c} ${c}`}>
              <title>{`${label}: ${text}`}</title>
            </circle>
          )}
        </svg>
        <span className="pointer-events-none absolute inset-0 flex items-center justify-center text-base font-semibold tabular-nums text-ink" aria-hidden>{text}</span>
      </div>
      <figcaption className="mt-2 text-xs font-medium text-ink">{label}</figcaption>
      {caption && <span className="text-[11px] text-ink-3">{caption}</span>}
    </figure>
  );
}
