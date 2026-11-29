import { useId } from "react";

/** Tiny trend line for KPI cards. Decorative next to the number, but summarised for screen readers. */
export function Sparkline({
  values,
  color = "var(--primary-dark)",
  label,
  width = 96,
  height = 32,
}: {
  values: number[];
  color?: string;
  label: string;
  width?: number;
  height?: number;
}) {
  const id = useId();
  const max = Math.max(1, ...values);
  const pad = 3;
  const x = (i: number) => (values.length < 2 ? width / 2 : (i / (values.length - 1)) * width);
  const y = (v: number) => height - pad - (v / max) * (height - pad * 2);
  const line = values.map((v, i) => `${i ? "L" : "M"}${x(i).toFixed(1)} ${y(v).toFixed(1)}`).join(" ");
  const total = values.reduce((a, b) => a + b, 0);
  return (
    <svg
      role="img"
      aria-label={`${label}: ${total} in total over ${values.length} days, peak ${Math.max(0, ...values)} a day`}
      viewBox={`0 0 ${width} ${height}`}
      width={width}
      height={height}
      className="shrink-0 overflow-visible"
    >
      <title>{label}</title>
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={color} stopOpacity="0.28" />
          <stop offset="1" stopColor={color} stopOpacity="0" />
        </linearGradient>
      </defs>
      {values.length > 1 && <path d={`${line} L${width} ${height} L0 ${height} Z`} fill={`url(#${id})`} />}
      <path d={line} fill="none" stroke={color} strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" />
      {values.length > 0 && <circle cx={x(values.length - 1)} cy={y(values[values.length - 1])} r="2.25" fill={color} />}
    </svg>
  );
}
