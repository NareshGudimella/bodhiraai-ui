import type { SchoolRow } from "@/lib/super-api";

/** not in legacy layout: the pieces of an institution row (list and table views). Server-safe. */

const TONES = [
  ["#EDE9FE", "#6D28D9"], ["#DCFCE7", "#15803D"], ["#FEF3C7", "#B45309"], ["#FCE7F3", "#BE185D"],
  ["#DBEAFE", "#1D4ED8"], ["#CCFBF1", "#0F766E"], ["#FFE4E6", "#BE123C"], ["#E0E7FF", "#4338CA"],
] as const;

/** Initials on a colour picked from the name, so each institution keeps its own tone. */
export function InstitutionAvatar({ name, size = "md" }: { name: string; size?: "sm" | "md" }) {
  const ini = name.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]!.toUpperCase()).join("") || "?";
  let h = 0;
  for (const c of name) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  const [bg, fg] = TONES[h % TONES.length];
  return (
    <span aria-hidden className={`grid shrink-0 place-items-center rounded-xl font-semibold ring-1 ring-black/5 ${size === "sm" ? "size-8 text-xs" : "size-11 text-sm"}`} style={{ background: bg, color: fg }}>
      {ini}
    </span>
  );
}

const PLAN_STYLE: Record<string, string> = {
  free: "bg-line/60 text-ink-2 ring-line",
  starter: "bg-sky-100 text-sky-800 ring-sky-200",
  pro: "bg-violet-100 text-violet-800 ring-violet-200",
  enterprise: "bg-amber-100 text-amber-900 ring-amber-300",
};

export function PlanBadge({ plan }: { plan: string }) {
  return (
    <span className={`inline-flex items-center rounded-md px-1.5 py-0.5 text-[11px] font-semibold capitalize ring-1 ring-inset ${PLAN_STYLE[plan] ?? PLAN_STYLE.free}`}>
      {plan}
    </span>
  );
}

/** Days from today (local date) to a YYYY-MM-DD date; negative when past. */
export function daysUntil(date: string, today = new Date()) {
  const [y, m, d] = date.slice(0, 10).split("-").map(Number);
  const t = Date.UTC(today.getFullYear(), today.getMonth(), today.getDate());
  return Math.round((Date.UTC(y, m - 1, d) - t) / 86_400_000);
}

/** "until 2026-07-17", or an amber "Expires in 9 days" (within 30 days) / red "Expired". */
export function Expiry({ date }: { date: string }) {
  const n = daysUntil(date);
  if (n < 0) return <span className="font-medium text-danger">Expired {date.slice(0, 10)}</span>;
  if (n <= 30) return <span className="font-medium text-warning">{n === 0 ? "Expires today" : `Expires in ${n} day${n === 1 ? "" : "s"}`}</span>;
  return <span className="text-ink-3">until {date.slice(0, 10)}</span>;
}

/** Onboarding checklist (not in legacy): an admin, syllabuses, students and classes. */
export const SETUP = [
  ["admin", (s: SchoolRow) => (s.admins_count ?? 0) > 0, "Needs an admin"],
  ["syllabuses", (s: SchoolRow) => (s.syllabi_count ?? 0) > 0, "Needs syllabuses"],
  ["students", (s: SchoolRow) => (s.students_count ?? s.users_count) > 0, "Needs students"],
  ["classes", (s: SchoolRow) => s.classes_count > 0, "Needs classes"],
] as const;
export const setupSteps = (s: SchoolRow) => SETUP.filter(([, ok]) => ok(s)).length;

export function SetupMeter({ s }: { s: SchoolRow }) {
  const n = setupSteps(s);
  const next = SETUP.find(([, ok]) => !ok(s));
  const label = n === SETUP.length ? "Fully set up" : n === 0 ? "Not started" : next![2];
  return (
    <span className="inline-flex items-center gap-1.5 text-xs" title={`Setup ${n} of ${SETUP.length}: ${SETUP.map(([k, ok]) => `${ok(s) ? "✓" : "○"} ${k}`).join(", ")}`}>
      <span aria-hidden className="flex gap-0.5">
        {SETUP.map(([k], i) => <span key={k} className={`h-1.5 w-3 rounded-full ${i < n ? (n === SETUP.length ? "bg-success" : "bg-warning") : "bg-line"}`} />)}
      </span>
      <span className={n === SETUP.length ? "text-ink-2" : "font-medium text-warning"}>{label}</span>
    </span>
  );
}

/** "2h ago", "3 days ago", "Jun 2026". */
export function ago(iso?: string | null) {
  if (!iso) return null;
  const s = (Date.now() - new Date(iso).getTime()) / 1000;
  if (s < 3600) return `${Math.max(1, Math.round(s / 60))}m ago`;
  if (s < 86400) return `${Math.round(s / 3600)}h ago`;
  if (s < 86400 * 30) return `${Math.round(s / 86400)} day${Math.round(s / 86400) === 1 ? "" : "s"} ago`;
  return new Date(iso).toLocaleDateString("en-IN", { month: "short", year: "numeric" });
}

/** Used / limit with a thin bar (amber at 90%+). */
export function SeatBar({ label, used, max }: { label: string; used: number; max?: number }) {
  const pct = max ? Math.min(100, (used / max) * 100) : 0;
  return (
    <div className="min-w-0">
      <p className="flex items-baseline justify-between gap-2 whitespace-nowrap text-[11px] text-ink-3">
        <span>{label}</span>
        <span className="tabular-nums"><b className="font-semibold text-ink">{used.toLocaleString("en-IN")}</b>{max ? ` / ${max.toLocaleString("en-IN")}` : ""}</span>
      </p>
      {max ? (
        <div className="mt-1 h-1 overflow-hidden rounded-full bg-primary-light"><div className={`h-full rounded-full ${pct >= 90 ? "bg-warning" : "bg-primary"}`} style={{ width: `${pct}%` }} /></div>
      ) : null}
    </div>
  );
}
