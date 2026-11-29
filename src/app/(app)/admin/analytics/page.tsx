import type { Metadata } from "next";
import Link from "next/link";
import { ProgressRing } from "@/components/charts/ProgressRing";
import { CHART_COLORS } from "@/components/charts/scale";
import { EmptyState, PageHero, Panel, rowClass, rowLinkClass } from "@/components/kit";
import { adminApi } from "@/lib/admin-api";
import { Meter, RowArrow, plural } from "../admin-kit";

export const metadata: Metadata = { title: "Analytics" };

const [, BLUE, GREEN] = CHART_COLORS;

export default async function AdminAnalyticsPage() {
  const { classes, attendance_trend, totals } = await adminApi.analytics();
  // Legacy analytics.blade.php: the mean of the 7 daily percentages.
  const avgAttendance = attendance_trend.length
    ? Math.round(attendance_trend.reduce((n, d) => n + d.percent, 0) / attendance_trend.length)
    : 0;
  const best = attendance_trend.reduce<(typeof attendance_trend)[number] | null>((b, d) => (!b || d.percent > b.percent ? d : b), null);
  const students = classes.reduce((n, c) => n + c.students, 0);
  return (
    <div className="space-y-6">
      <PageHero
        eyebrow="Insights"
        title="Analytics"
        subtitle="Attendance, quiz scores and lesson progress across your classes."
        stats={[
          { label: "Average quiz score", value: `${totals.avg_quiz_percent}%`, hint: "across classes" },
          { label: "Avg Attendance (7 days)", value: `${avgAttendance}%`, hint: "last 7 days avg" },
          { label: "Quiz attempts", value: totals.quiz_attempts.toLocaleString("en-IN"), hint: "total submitted" },
          { label: "Lessons completed", value: totals.lessons_completed.toLocaleString("en-IN"), hint: students ? `by ${plural(students, "student")}` : undefined },
        ]}
        aside={<ProgressRing value={totals.avg_quiz_percent} label="Quiz average" size={76} color={BLUE} />}
      />

      <div className="grid gap-6 [&>*]:min-w-0 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        <Panel title="Attendance, last 7 days" subtitle={best && best.percent > 0 ? `Best day ${best.date} · ${best.percent}%` : "No attendance marked this week"}>
          <ol className="flex h-52 items-end gap-2 sm:gap-3" aria-label="Attendance percent by day">
            {attendance_trend.map((d) => (
              <li key={d.date} className="flex h-full flex-1 flex-col items-center justify-end gap-1.5">
                <span className={`text-xs tabular-nums ${d.percent ? "font-medium text-ink" : "text-ink-3"}`}>{d.percent}%</span>
                <span className="relative w-full max-w-12 flex-1 overflow-hidden rounded-lg bg-line/50" aria-hidden>
                  <span className="absolute inset-x-0 bottom-0 rounded-lg" style={{ height: `${Math.min(100, d.percent)}%`, background: GREEN }} />
                </span>
                <span className="whitespace-nowrap text-[11px] text-ink-3">{d.date}</span>
              </li>
            ))}
          </ol>
        </Panel>
        <Panel title="This week" subtitle="Averages across the institution">
          <div className="grid grid-cols-2 gap-4">
            <ProgressRing value={avgAttendance} label="Attendance" caption="7-day average" color={GREEN} />
            <ProgressRing value={totals.avg_quiz_percent} label="Quiz average" caption={plural(totals.quiz_attempts, "attempt")} color={BLUE} />
          </div>
        </Panel>
      </div>

      <Panel title="By class" subtitle={classes.length ? `${plural(classes.length, "class", "classes")} · ${plural(students, "student")}` : undefined} flush>
        {classes.length ? (
          <ul className="divide-y divide-line">
            {classes.map((c) => (
              <li key={c.id} className={`${rowClass} flex-wrap`}>
                <div className="min-w-40 flex-1">
                  <Link href={`/classes/${c.slug ?? c.id}`} className={rowLinkClass}>{c.label}</Link>
                  <p className={`mt-0.5 text-xs ${c.students ? "text-ink-3" : "font-medium text-warning"}`}>{c.students ? plural(c.students, "student") : "No students yet"}</p>
                </div>
                <div className="grid min-w-60 flex-[2] grid-cols-2 gap-6">
                  <Meter label="Attendance" value={c.attendance_percent} color={GREEN} />
                  <Meter label="Quiz average" value={c.avg_quiz_percent} color={BLUE} />
                </div>
                <RowArrow />
              </li>
            ))}
          </ul>
        ) : <EmptyState icon="📈" title="No classes yet" hint="Create classes to compare them here." action={<Link href="/classes" className="text-sm font-semibold text-brand hover:underline">Go to Classes →</Link>} />}
      </Panel>
    </div>
  );
}
