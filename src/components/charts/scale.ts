/** Shared helpers for the hand-rolled SVG charts. */

/** Series colours: dashboard tokens first, then two neutrals that stay legible in both themes. */
export const CHART_COLORS = ["var(--primary-dark)", "#2f6b8f", "var(--success)", "#8b3a62", "var(--text-3)"];

/** Round `max` up to a 1/2/5 x 10^n step so axis labels are tidy. Returns at least 4. */
export function niceMax(max: number, ticks = 4): { max: number; step: number } {
  const top = Math.max(max, 1);
  const raw = top / ticks;
  const pow = 10 ** Math.floor(Math.log10(raw));
  const f = raw / pow;
  // Whole-number steps (counts, rupees); only as many steps as reach the top, so 100 stays 100 (not 200).
  const step = Math.max(1, (f <= 1 ? 1 : f <= 2 ? 2 : f <= 5 ? 5 : 10) * pow);
  return { max: step * Math.max(1, Math.ceil(top / step)), step };
}

/** 1.2k, 3.4M: axis and tooltip numbers. */
export const compact = (n: number) =>
  new Intl.NumberFormat("en-IN", { notation: "compact", maximumFractionDigits: 1 }).format(n);

export const full = (n: number) => new Intl.NumberFormat("en-IN").format(n);

/**
 * Smooth SVG path through points (monotone cubic, Fritsch–Carlson): it never overshoots,
 * so a count curve never dips below zero or above its peak between days.
 */
export function smoothPath(pts: [number, number][]): string {
  const n = pts.length;
  if (n === 0) return "";
  if (n < 3) return pts.map(([px, py], i) => `${i ? "L" : "M"}${px.toFixed(1)} ${py.toFixed(1)}`).join(" ");
  const dx = pts.slice(1).map(([px], i) => px - pts[i][0]);
  const m = pts.slice(1).map(([, py], i) => (py - pts[i][1]) / dx[i]);
  const t = pts.map((_, i) => (i === 0 ? m[0] : i === n - 1 ? m[n - 2] : m[i - 1] * m[i] <= 0 ? 0 : (m[i - 1] + m[i]) / 2));
  for (let i = 0; i < n - 1; i++) {
    if (m[i] === 0) { t[i] = 0; t[i + 1] = 0; continue; }
    const a = t[i] / m[i], b = t[i + 1] / m[i], s = a * a + b * b;
    if (s > 9) { const k = 3 / Math.sqrt(s); t[i] = k * a * m[i]; t[i + 1] = k * b * m[i]; }
  }
  let d = `M${pts[0][0].toFixed(1)} ${pts[0][1].toFixed(1)}`;
  for (let i = 0; i < n - 1; i++) {
    const h = dx[i] / 3;
    d += ` C${(pts[i][0] + h).toFixed(1)} ${(pts[i][1] + h * t[i]).toFixed(1)} ${(pts[i + 1][0] - h).toFixed(1)} ${(pts[i + 1][1] - h * t[i + 1]).toFixed(1)} ${pts[i + 1][0].toFixed(1)} ${pts[i + 1][1].toFixed(1)}`;
  }
  return d;
}
