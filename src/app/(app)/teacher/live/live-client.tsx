"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  EmptyState,
  PageHero,
  Panel,
  Segmented,
  StatusPill,
  heroPrimary,
  rowClass,
  rowLinkClass,
} from "@/components/kit";
import { usePageData } from "@/components/browser-page";
import type { TeacherLive } from "@/lib/teacher-api";
import { when } from "@/app/(app)/student/live/live-card";
import { LIVE_PILL, RowArrow, plural } from "../parts";

/** Date tile: the day and month as entered (UTC, see `when`). */
function DateTile({ iso }: { iso: string }) {
  const d = new Date(iso);
  return (
    <span
      aria-hidden
      className="flex size-12 shrink-0 flex-col items-center justify-center rounded-xl bg-primary-light leading-none text-brand ring-1 ring-line"
    >
      <span className="text-[10px] font-semibold uppercase tracking-wide">
        {d.toLocaleString("en-IN", { month: "short", timeZone: "UTC" })}
      </span>
      <span className="mt-0.5 text-lg font-semibold tabular-nums">
        {d.getUTCDate()}
      </span>
    </span>
  );
}

function LiveRows({ rows }: { rows: TeacherLive[] }) {
  return (
    <ul className="divide-y divide-line">
      {rows.map((c) => {
        const pill = LIVE_PILL[c.live_status];
        const past = c.live_status === "ended";
        return (
          <li key={c.id} className={rowClass}>
            <DateTile iso={c.scheduled_at} />
            <div className="min-w-0 flex-1">
              <Link
                href={`/app/live-classes/${c.slug ?? c.id}`}
                className={rowLinkClass}
              >
                {c.title}
              </Link>
              <p className="mt-0.5 truncate text-xs text-ink-3">
                {[c.audience.label, c.subject].filter(Boolean).join(" · ")}
              </p>
              <p className="mt-1.5 flex flex-wrap gap-x-3 gap-y-1 text-xs text-ink-2">
                <span>{when(c.scheduled_at)}</span>
                <span>{c.duration_min} min</span>
                {c.live_status !== "cancelled" && (
                  <span>
                    {c.attendees_count || past
                      ? `${c.attendees_count} ${past ? "attended" : "joined"}`
                      : "No one joined yet"}
                  </span>
                )}
              </p>
            </div>
            <StatusPill tone={pill.tone}>{pill.label}</StatusPill>
            <RowArrow />
          </li>
        );
      })}
    </ul>
  );
}

const TABS = [
  ["", "All"],
  ["upcoming", "Upcoming"],
  ["past", "Past"],
] as const;

/** `?show=upcoming|past` picks one section (not in legacy). 2026-11-30: loaded in the browser. */
export function LiveClient() {
  const showParam = useSearchParams().get("show");
  const { data: classes, gate } = usePageData<TeacherLive[]>(
    "/teacher/live-classes",
    {},
    "live classes",
  );
  if (gate) return gate;
  if (!classes) return null;
  const show =
    showParam === "upcoming" || showParam === "past" ? showParam : "";
  // Upcoming: scheduled or running (soonest first). Past: ended or cancelled (newest first, as the API orders them).
  const upcoming = classes
    .filter((c) => c.live_status === "scheduled" || c.live_status === "live")
    .reverse();
  const past = classes.filter(
    (c) => c.live_status === "ended" || c.live_status === "cancelled",
  );
  const liveNow = classes.filter((c) => c.live_status === "live").length;
  const ended = classes.filter((c) => c.live_status === "ended");
  const attended = ended.reduce((n, c) => n + c.attendees_count, 0);
  const counts = {
    "": classes.length,
    upcoming: upcoming.length,
    past: past.length,
  };

  return (
    <div className="space-y-6">
      <PageHero
        eyebrow="Teaching"
        title="Live classes"
        subtitle="Online sessions you host for a class, a syllabus or the whole school."
        actions={
          <Link href="/app/live-classes/new" className={heroPrimary}>
            + Schedule
          </Link>
        }
        stats={[
          {
            label: "Upcoming",
            value: upcoming.length,
            hint: liveNow ? `${liveNow} live now` : "scheduled",
          },
          {
            label: "Held",
            value: ended.length,
            hint: plural(past.length - ended.length, "cancelled", "cancelled"),
          },
          {
            label: "Attendance",
            value: attended,
            hint: ended.length
              ? `≈ ${(attended / ended.length).toFixed(1)} per session`
              : "no sessions held yet",
          },
          {
            label: "Hours taught",
            value:
              Math.round(ended.reduce((n, c) => n + c.duration_min, 0) / 6) /
              10,
            hint: "scheduled length of held sessions",
          },
        ]}
      />

      <div className="flex">
        <Segmented
          label="Show"
          items={TABS.map(([k, label]) => ({
            key: k || "all",
            href: k ? `/app/live-classes?show=${k}` : "/app/live-classes",
            on: show === k,
            label,
            count: counts[k],
          }))}
        />
      </div>

      {show !== "past" && (
        <Panel
          title="Upcoming"
          subtitle={
            upcoming.length
              ? `${plural(upcoming.length, "session")}, soonest first`
              : undefined
          }
          flush
        >
          {upcoming.length ? (
            <LiveRows rows={upcoming} />
          ) : (
            <EmptyState
              icon="🎥"
              title="No upcoming live classes"
              hint="Schedule one to get started."
              action={
                <Link href="/app/live-classes/new" className={heroPrimary}>
                  + Schedule
                </Link>
              }
            />
          )}
        </Panel>
      )}
      {show !== "upcoming" && (
        <Panel
          title="Past"
          subtitle={
            past.length
              ? `${plural(past.length, "session")}, newest first`
              : undefined
          }
          flush
        >
          {past.length ? (
            <LiveRows rows={past} />
          ) : (
            <EmptyState
              icon="🕘"
              title="No past sessions"
              hint="Completed sessions will appear here."
            />
          )}
        </Panel>
      )}
    </div>
  );
}
