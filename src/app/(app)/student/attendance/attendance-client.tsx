"use client";

import { Donut } from "@/components/charts/Donut";
import { CHART_COLORS } from "@/components/charts/scale";
import { EmptyState, PageHero, Panel, StatusPill } from "@/components/kit";
import type { MyAttendance } from "@/lib/student-api";
import { usePageData } from "@/components/browser-page";

const [GOLD, , GREEN, , GREY] = CHART_COLORS;
const TONE: Record<string, string> = {
  present: "bg-success text-white",
  late: "bg-warning text-white",
  absent: "bg-danger text-white",
  excused: "bg-ink-3/40 text-ink",
};
const PILL: Record<string, "success" | "warning" | "danger" | "neutral"> = {
  present: "success",
  late: "warning",
  absent: "danger",
  excused: "neutral",
};
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const WEEK = ["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"];

/** Year-month keys from the oldest to the newest month in range ("2026-11"). */
function monthsBetween(from: string, to: string): string[] {
  const out: string[] = [];
  const d = new Date(`${from.slice(0, 7)}-01T00:00:00Z`);
  const end = to.slice(0, 7);
  while (d.toISOString().slice(0, 7) <= end) {
    out.push(d.toISOString().slice(0, 7));
    d.setUTCMonth(d.getUTCMonth() + 1);
  }
  return out;
}
const today = () => new Date().toISOString().slice(0, 10);

/** not in legacy (2026-11-29): the student's own attendance, month by month. */
export function AttendanceClient() {
  const { data, gate } = usePageData<MyAttendance>(
    "/student/attendance",
    { days: 180 },
    "your attendance",
  );
  if (gate || !data) return gate;
  const { since, summary: s, records } = data;
  const byDate = new Map(records.map((r) => [r.date, r]));
  // Months with a register, plus the current one; newest first.
  const months = monthsBetween(since, today())
    .filter(
      (m) =>
        m === today().slice(0, 7) || records.some((r) => r.date.startsWith(m)),
    )
    .reverse();
  return (
    <div className="space-y-6">
      <PageHero
        eyebrow="Attendance"
        title="My attendance"
        subtitle="Every day your class register was taken in the last six months."
        icon="🗓️"
        stats={[
          {
            label: "Attendance",
            value: s.percent === null ? "–" : `${s.percent}%`,
            hint: s.marked
              ? `${s.present + s.late} of ${s.marked} days`
              : "no register yet",
          },
          {
            label: "Present",
            value: s.present,
            hint: s.late ? `+ ${s.late} late` : "on time",
          },
          {
            label: "Absent",
            value: s.absent,
            hint: s.excused ? `${s.excused} excused` : "days missed",
          },
          { label: "Marked days", value: s.marked, hint: "last 6 months" },
        ]}
      />
      {s.marked ? (
        <div className="grid gap-6 [&>*]:min-w-0 xl:grid-cols-[minmax(0,1fr)_340px]">
          <div className="space-y-6">
            <Panel
              title="Calendar"
              subtitle="Green present · amber late · red absent · grey excused"
            >
              <div className="grid gap-6 sm:grid-cols-2 2xl:grid-cols-3">
                {months.map((m) => {
                  const first = new Date(`${m}-01T00:00:00Z`);
                  const daysIn = new Date(
                    Date.UTC(
                      first.getUTCFullYear(),
                      first.getUTCMonth() + 1,
                      0,
                    ),
                  ).getUTCDate();
                  const offset = (first.getUTCDay() + 6) % 7; // Monday first
                  return (
                    <div key={m}>
                      <p className="mb-2 text-sm font-semibold text-ink">
                        {first.toLocaleDateString("en-IN", {
                          month: "long",
                          year: "numeric",
                          timeZone: "UTC",
                        })}
                      </p>
                      <div className="grid grid-cols-7 gap-1 text-center text-[11px]">
                        {WEEK.map((w) => (
                          <span key={w} className="text-ink-3">
                            {w}
                          </span>
                        ))}
                        {Array.from({ length: offset }, (_, i) => (
                          <span key={`e${i}`} />
                        ))}
                        {Array.from({ length: daysIn }, (_, i) => {
                          const date = `${m}-${String(i + 1).padStart(2, "0")}`;
                          const r = byDate.get(date);
                          return (
                            <span
                              key={date}
                              title={
                                r
                                  ? `${date}: ${cap(r.status)}${r.remarks ? ` · ${r.remarks}` : ""}`
                                  : date
                              }
                              className={`grid aspect-square place-items-center rounded-md tabular-nums ${r ? (TONE[r.status] ?? "bg-line") : date === today() ? "ring-1 ring-primary text-ink" : "text-ink-3"}`}
                            >
                              {i + 1}
                            </span>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>
            </Panel>
          </div>
          <div className="space-y-6">
            <Panel title="Summary">
              <Donut
                label="Attendance"
                centerLabel="days"
                size={132}
                slices={[
                  { label: "Present", value: s.present, color: GREEN },
                  { label: "Late", value: s.late, color: GOLD },
                  { label: "Absent", value: s.absent, color: "var(--danger)" },
                  { label: "Excused", value: s.excused, color: GREY },
                ]}
              />
            </Panel>
            <Panel title="Recent days" flush>
              <ul className="divide-y divide-line">
                {records.slice(0, 12).map((r) => (
                  <li
                    key={r.date}
                    className="flex items-center gap-3 px-5 py-2.5"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="text-sm text-ink">
                        {new Date(`${r.date}T00:00:00Z`).toLocaleDateString(
                          "en-IN",
                          {
                            weekday: "short",
                            day: "numeric",
                            month: "short",
                            timeZone: "UTC",
                          },
                        )}
                      </p>
                      <p className="truncate text-xs text-ink-3">
                        {[r.class, r.remarks].filter(Boolean).join(" · ")}
                      </p>
                    </div>
                    <StatusPill tone={PILL[r.status] ?? "neutral"}>
                      {cap(r.status)}
                    </StatusPill>
                  </li>
                ))}
              </ul>
            </Panel>
          </div>
        </div>
      ) : (
        <Panel>
          <EmptyState
            icon="🗓️"
            title="No attendance yet"
            hint="Days appear here once your class teacher takes the register."
          />
        </Panel>
      )}
    </div>
  );
}
