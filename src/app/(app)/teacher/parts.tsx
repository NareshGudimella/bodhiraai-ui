import type { ReactNode } from "react";
import { StatusPill } from "@/components/kit";
import type { TeacherLive } from "@/lib/teacher-api";

/** Small presentational helpers shared by the /teacher pages (dashboard kit, not in legacy). Server-safe. */

export const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

export const Icon = ({ d, className = "size-4" }: { d: string; className?: string }) => (
  <svg aria-hidden viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className={`shrink-0 ${className}`}>
    <path d={d} />
  </svg>
);
const ARROW = "M7.5 5l5 5-5 5";

/** Chevron at the end of a big-link row. */
export const RowArrow = () => <Icon d={ARROW} className="mt-0.5 size-4 text-ink-3 transition group-hover:translate-x-0.5 group-hover:text-ink" />;

/** Due dates print in UTC, as legacy stores and shows them. */
export const dueText = (iso: string | null) =>
  iso ? new Date(iso).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short", timeZone: "UTC" }) : "No due date";

/** Open (due later), past due, or no due date; drafts first. */
export function dueState(iso: string | null, published = true, now = Date.now()): { key: "draft" | "open" | "past" | "none"; pill: ReactNode } {
  if (!published) return { key: "draft", pill: <StatusPill tone="neutral">Draft</StatusPill> };
  if (!iso) return { key: "none", pill: <StatusPill tone="neutral">No due date</StatusPill> };
  const days = Math.ceil((Date.parse(iso) - now) / 86_400_000);
  if (days < 0 || Date.parse(iso) < now) return { key: "past", pill: <StatusPill tone="neutral">Past due</StatusPill> };
  return { key: "open", pill: <StatusPill tone={days <= 2 ? "warning" : "success"}>{days === 0 ? "Due today" : days === 1 ? "Due tomorrow" : `Due in ${days} days`}</StatusPill> };
}

/** Round avatar: the photo, else the initial. */
export function Avatar({ src, name, className = "size-10 text-sm" }: { src?: string | null; name: string; className?: string }) {
  return src ? (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={src} alt="" className={`${className} shrink-0 rounded-full object-cover ring-1 ring-line`} />
  ) : (
    <span aria-hidden className={`${className} grid shrink-0 place-items-center rounded-full bg-primary-light font-semibold text-brand ring-1 ring-line`}>
      {name.charAt(0).toUpperCase() || "?"}
    </span>
  );
}

export const LIVE_PILL: Record<TeacherLive["live_status"], { label: string; tone: "success" | "warning" | "neutral" | "danger" }> = {
  live: { label: "Live now", tone: "success" },
  scheduled: { label: "Scheduled", tone: "warning" },
  ended: { label: "Ended", tone: "neutral" },
  cancelled: { label: "Cancelled", tone: "danger" },
};

/** A percentage or a dash, and the tone the number deserves (not in legacy, 2026-11-29). */
export const pctText = (v: number | null | undefined) => (v == null ? "–" : `${v}%`);
export const pctTone = (v: number | null | undefined) => (v == null ? "neutral" : v >= 75 ? "success" : v >= 50 ? "warning" : "danger") as "neutral" | "success" | "warning" | "danger";
export const sinceText = (iso: string | null) => {
  if (!iso) return "Never signed in";
  const days = Math.floor((Date.now() - Date.parse(iso)) / 86_400_000);
  return days <= 0 ? "Active today" : days === 1 ? "Active yesterday" : `Active ${days} days ago`;
};

/** A percentage pill, or a quiet dash when there's no number yet. */
export const PctPill = ({ value, prefix = "" }: { value: number | null | undefined; prefix?: string }) =>
  value == null ? <span className="text-xs text-ink-3">{prefix}–</span> : <StatusPill tone={pctTone(value)}>{prefix}{value}%</StatusPill>;
export const statusText = (s: string) => s.charAt(0).toUpperCase() + s.slice(1).replace(/_/g, " ");
