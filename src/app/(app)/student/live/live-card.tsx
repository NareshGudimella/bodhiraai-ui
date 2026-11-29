import Link from "next/link";
import { StatusPill } from "@/components/kit";
import type { LiveClass } from "@/lib/student-api";

export const STATUS: Record<LiveClass["live_status"], { label: string; tone: "success" | "brand" | "neutral" }> = {
  live: { label: "● Live now", tone: "success" },
  scheduled: { label: "Upcoming", tone: "brand" },
  ended: { label: "Ended", tone: "neutral" },
  cancelled: { label: "Cancelled", tone: "neutral" },
};

/**
 * The time exactly as the teacher entered it. Legacy stores the typed wall-clock
 * value (labelled UTC) and prints it unconverted, so this formats in UTC too.
 */
export const when = (iso: string) =>
  new Date(iso).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short", timeZone: "UTC" });

/** StatusPill tones for the student cards (STATUS above keeps the Pill tones the teacher pages use). */
export const PILL: Record<LiveClass["live_status"], "success" | "warning" | "neutral" | "danger"> = {
  live: "success",
  scheduled: "warning",
  ended: "neutral",
  cancelled: "danger",
};
const LABEL: Record<LiveClass["live_status"], string> = { live: "Live now", scheduled: "Upcoming", ended: "Ended", cancelled: "Cancelled" };

export function LiveCard({ c, href, subject }: { c: LiveClass; href?: string; subject?: string | null; i?: number }) {
  const d = new Date(c.scheduled_at);
  const live = c.live_status === "live";
  return (
    <Link
      href={href ?? `/app/live-classes/${c.slug ?? c.id}`}
      className={`group flex h-full items-start gap-4 rounded-2xl bg-card p-4 shadow-card ring-1 transition hover:-translate-y-0.5 hover:shadow-lg ${live ? "ring-success/40" : "ring-line"}`}
    >
      <span aria-hidden className={`grid w-14 shrink-0 rounded-xl py-1.5 text-center ring-1 ${live ? "bg-success/10 text-success ring-success/25" : "bg-primary-light text-ink ring-line"}`}>
        <span className="text-[11px] font-semibold uppercase">{d.toLocaleDateString("en-IN", { month: "short", timeZone: "UTC" })}</span>
        <span className="text-xl font-semibold leading-tight tabular-nums">{d.getUTCDate()}</span>
      </span>
      <span className="min-w-0 flex-1">
        <span className="flex items-start justify-between gap-2">
          <span className="font-semibold text-ink group-hover:underline">{c.title}</span>
          <StatusPill tone={PILL[c.live_status]}>{LABEL[c.live_status]}</StatusPill>
        </span>
        {(subject ?? c.subject) && <span className="mt-0.5 block text-xs font-medium text-primary-dark">📚 {subject ?? c.subject}</span>}
        <span className="mt-1 block text-xs text-ink-2">
          {when(c.scheduled_at)} · {c.duration_min} min
        </span>
        {c.host_name && <span className="block text-xs text-ink-3">with {c.host_name}</span>}
      </span>
    </Link>
  );
}
