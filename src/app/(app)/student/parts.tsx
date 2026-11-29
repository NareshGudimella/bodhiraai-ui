import Link from "next/link";
import { tintTile } from "@/components/kit";
import type { Subject } from "@/lib/student-api";

/** Student-area presentation helpers (not in legacy, 2026-11-29): dashboard kit applied to the student pages. */

export const plural = (n: number, one: string, many = `${one}s`) => `${n.toLocaleString("en-IN")} ${n === 1 ? one : many}`;

export const ARROW = "M7.5 5l5 5-5 5";
export const CHECK = "M4.5 10.5l3.5 3.5 7.5-8";
export const LOCK = "M6 9V6.5a4 4 0 0 1 8 0V9M5 9h10v8H5z";
export const PLAY = "M7 5.5v9l7.5-4.5z";
export const CLOCK = "M10 18a8 8 0 1 0 0-16 8 8 0 0 0 0 16Zm0-12v4l2.5 2.5";
export const DOC = "M6 2.5h5.5L15 6v11.5H6zM11 2.5V6.5h4M8.5 10h4M8.5 13h4";

export const Icon = ({ d, className = "size-4" }: { d: string; className?: string }) => (
  <svg aria-hidden viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className={`shrink-0 ${className}`}>
    <path d={d} />
  </svg>
);

/** The trailing chevron of a row link. */
export const RowArrow = () => <Icon d={ARROW} className="mt-0.5 size-4 text-ink-3 transition group-hover:translate-x-0.5 group-hover:text-ink" />;

/** Progress bar in any CSS colour (ui.tsx `ProgressBar` is brand-only). */
export function Meter({ value, color = "var(--primary-dark)", label, className = "h-1.5" }: { value: number; color?: string; label: string; className?: string }) {
  const pct = Math.max(0, Math.min(100, value));
  return (
    <div role="progressbar" aria-label={label} aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} className={`w-full overflow-hidden rounded-full bg-line/70 ${className}`}>
      <div className="h-full rounded-full transition-[width]" style={{ width: `${pct}%`, background: color }} />
    </div>
  );
}

/** A subject as a tinted card with its lesson progress. */
export function SubjectCard({ s }: { s: Subject }) {
  const accent = s.color || "var(--primary-dark)";
  const c = s.completion;
  const pct = c?.percent ?? 0;
  return (
    <Link
      href={`/app/subjects/${s.url_slug ?? s.id}`}
      className="group relative flex h-full flex-col overflow-hidden rounded-2xl bg-card p-5 shadow-card ring-1 ring-line transition hover:-translate-y-0.5 hover:shadow-lg"
    >
      <span aria-hidden className="pointer-events-none absolute inset-0" style={{ background: `linear-gradient(150deg, color-mix(in srgb, ${accent} 12%, transparent) 0%, transparent 45%)` }} />
      <span className="relative flex items-start gap-3">
        <span aria-hidden className="grid size-12 shrink-0 place-items-center rounded-xl text-2xl ring-1 ring-line" style={tintTile(s.color)}>
          {s.icon ?? "📘"}
        </span>
        <span className="min-w-0 flex-1">
          <span className="block truncate font-semibold text-ink group-hover:underline">{s.name}</span>
          <span className="block text-xs text-ink-3">
            {[
              s.grade ? `Grade ${s.grade}` : "All grades",
              s.chapters_count !== undefined && (s.chapters_count ? plural(s.chapters_count, "chapter") : "No chapters yet"),
              !!c?.lessons_total && plural(c.lessons_total, "lesson"),
            ]
              .filter(Boolean)
              .join(" · ")}
          </span>
        </span>
        <RowArrow />
      </span>
      {s.description && <span className="relative mt-3 line-clamp-2 text-sm text-ink-2">{s.description}</span>}
      {c && c.lessons_total > 0 && (
        <span className="relative mt-auto block pt-4">
          <span className="mb-1.5 flex items-baseline justify-between text-xs">
            <span className="text-ink-3">
              {c.lessons_completed ? `${c.lessons_completed} of ${plural(c.lessons_total, "lesson")} done` : "Not started yet"}
            </span>
            <span className="font-semibold tabular-nums text-ink">{pct}%</span>
          </span>
          <Meter value={pct} color={accent} label={`${s.name} progress`} />
        </span>
      )}
    </Link>
  );
}
