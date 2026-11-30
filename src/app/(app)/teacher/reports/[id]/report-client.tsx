"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { ProgressRing } from "@/components/charts/ProgressRing";
import {
  EmptyState,
  PageHero,
  Panel,
  StatusPill,
  Trail,
  heroPrimary,
  heroSecondary,
} from "@/components/kit";
import {
  LoadFailed,
  PageSkeleton,
  usePageData,
} from "@/components/browser-page";
import { mediaUrlBrowser } from "@/lib/media-browser";
import type { ClassInsights } from "@/lib/admin-api";
import type { ClassOverview } from "@/lib/teacher-api";
import { useBrowserData } from "@/lib/use-browser-data";
import { Meter } from "../../../admin/admin-kit";
import { Avatar, PctPill, pctText, plural, sinceText } from "../../parts";

const shortDay = (iso: string) =>
  new Intl.DateTimeFormat("en-IN", {
    day: "numeric",
    month: "short",
    timeZone: "UTC",
  }).format(new Date(`${iso}T00:00:00Z`));
const due = (iso: string | null) =>
  iso
    ? new Intl.DateTimeFormat("en-IN", {
        day: "numeric",
        month: "short",
        timeZone: "Asia/Kolkata",
      }).format(new Date(iso))
    : "No due date";

/** not in legacy (2026-11-29): one class in depth, for its teacher. */
/** 2026-11-30: loaded in the browser. */
export function ClassReportClient() {
  // useParams keeps non-ASCII slugs percent-encoded: decode before re-encoding (Hindi lesson slugs 404ed).
  const { id = "" } = useParams<{ id: string }>();
  const { data: ins, gate } = usePageData<ClassInsights>(
    `/teacher/classes/${encodeURIComponent(decodeURIComponent(id))}/insights`,
    {},
    "report",
  );
  const {
    data: classes,
    error,
    loading,
    reload,
  } = useBrowserData<ClassOverview[]>("/teacher/overview");
  if (gate) return gate;
  if (!ins || loading) return <PageSkeleton label="Loading report" />;
  if (!classes)
    return (
      <LoadFailed error={error} what="report" reload={() => void reload()} />
    );
  const c = classes.find(
    (x) => String(x.slug ?? x.id) === id || String(x.id) === id,
  );
  const label = c?.label ?? "Class";
  const base = `/app/classes/${c?.slug ?? c?.id ?? id}`;
  const worry = ins.students
    .filter(
      (s) =>
        (s.attendance_30d_percent ?? 100) < 75 ||
        (s.avg_quiz_percent ?? 100) < 50,
    )
    .sort(
      (a, b) =>
        Math.min(a.attendance_30d_percent ?? 100, a.avg_quiz_percent ?? 100) -
        Math.min(b.attendance_30d_percent ?? 100, b.avg_quiz_percent ?? 100),
    );
  const top = ins.students
    .filter((s) => s.avg_quiz_percent != null)
    .sort((a, b) => (b.avg_quiz_percent ?? 0) - (a.avg_quiz_percent ?? 0))
    .slice(0, 5);
  const neverIn = ins.students.filter((s) => !s.last_login_at).length;

  return (
    <div className="space-y-6">
      <Trail
        items={[{ href: "/app/reports", label: "Class reports" }, { label }]}
      />
      <PageHero
        icon={<span className="font-semibold">{c?.grade ?? "#"}</span>}
        eyebrow="Class report"
        title={label}
        chips={
          c?.academic_year
            ? [{ label: `A.Y ${c.academic_year}`, tone: "brand" }]
            : undefined
        }
        actions={
          <>
            <Link href={base} className={heroSecondary}>
              Class page
            </Link>
            <Link href={`${base}/attendance`} className={heroPrimary}>
              Take attendance
            </Link>
          </>
        }
        stats={[
          {
            label: "Students",
            value: ins.students.length,
            hint: neverIn ? `${neverIn} never signed in` : "all have signed in",
          },
          {
            label: "Test average",
            value: pctText(ins.avg_quiz_percent),
            hint: "class average",
          },
          {
            label: "Hand-in rate",
            value: pctText(ins.assignments.submission_percent),
            hint: "latest assignments",
          },
          {
            label: "Overdue",
            value: ins.assignments.overdue,
            hint: `of ${plural(ins.assignments.published, "published assignment")}`,
          },
        ]}
        aside={
          <ProgressRing
            value={ins.attendance_14d_percent}
            label="Attendance"
            caption="last 14 days"
            size={76}
          />
        }
      />

      <Panel
        title="Attendance, last 14 days"
        subtitle="Share present or late on each marked day"
      >
        <div
          className="flex h-36 items-end gap-1.5"
          role="list"
          aria-label="Daily attendance"
        >
          {ins.attendance_14d.map((d) => (
            <div
              key={d.date}
              role="listitem"
              className="flex h-full min-w-0 flex-1 flex-col items-center justify-end gap-1"
              title={`${shortDay(d.date)}: ${d.percent == null ? "not marked" : `${d.percent}%`}`}
            >
              <span className="text-[10px] tabular-nums text-ink-3">
                {d.percent == null ? "" : d.percent}
              </span>
              <span
                className={`w-full rounded-t ${d.percent == null ? "bg-line/60" : d.percent >= 75 ? "bg-primary-dark" : "bg-warning"}`}
                style={{
                  height: `${d.percent == null ? 4 : Math.max(4, d.percent)}%`,
                }}
              />
              <span className="truncate text-[10px] text-ink-3">
                {shortDay(d.date).split(" ")[0]}
              </span>
            </div>
          ))}
        </div>
      </Panel>

      <div className="grid items-start gap-6 [&>*]:min-w-0 lg:grid-cols-2">
        <Panel
          title="Needs attention"
          subtitle="Under 75% attendance or a 50% test average"
          flush
        >
          {worry.length ? (
            <ul className="divide-y divide-line">
              {worry.slice(0, 8).map((s) => (
                <li
                  key={s.id}
                  className="group relative flex items-center gap-3 px-5 py-3 hover:bg-primary-light/40"
                >
                  <Avatar
                    src={mediaUrlBrowser(s.avatar)}
                    name={s.name}
                    className="size-9 text-sm"
                  />
                  <div className="min-w-0 flex-1">
                    <Link
                      href={`/app/students/${s.public_id ?? s.id}`}
                      className="font-medium text-ink after:absolute after:inset-0 group-hover:underline"
                    >
                      {s.name}
                    </Link>
                    <p className="text-xs text-ink-3">
                      {sinceText(s.last_login_at)}
                    </p>
                  </div>
                  <PctPill prefix="Att. " value={s.attendance_30d_percent} />
                  <PctPill prefix="Tests " value={s.avg_quiz_percent} />
                </li>
              ))}
            </ul>
          ) : (
            <EmptyState
              icon="🎯"
              title="No one needs attention"
              hint="Everyone is above the thresholds."
            />
          )}
        </Panel>

        <Panel title="Top performers" subtitle="Best test averages" flush>
          {top.length ? (
            <ul className="divide-y divide-line">
              {top.map((s, i) => (
                <li
                  key={s.id}
                  className="group relative flex items-center gap-3 px-5 py-3 hover:bg-primary-light/40"
                >
                  <span className="w-5 text-center text-sm font-semibold tabular-nums text-ink-3">
                    {i + 1}
                  </span>
                  <Avatar
                    src={mediaUrlBrowser(s.avatar)}
                    name={s.name}
                    className="size-9 text-sm"
                  />
                  <Link
                    href={`/app/students/${s.public_id ?? s.id}`}
                    className="min-w-0 flex-1 truncate font-medium text-ink after:absolute after:inset-0 group-hover:underline"
                  >
                    {s.name}
                  </Link>
                  <span className="text-sm font-semibold tabular-nums text-ink">
                    {pctText(s.avg_quiz_percent)}
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <EmptyState
              icon="🏆"
              title="No test results yet"
              hint="Scores appear once students take tests."
            />
          )}
        </Panel>

        <Panel
          title="Subjects"
          subtitle={plural(ins.subjects.length, "subject")}
        >
          {ins.subjects.length ? (
            <ul className="space-y-4">
              {ins.subjects.map((s) => (
                <li key={s.id}>
                  <div className="mb-1 flex justify-between gap-2 text-sm">
                    <span className="font-medium text-ink">{s.name}</span>
                    <span className="text-xs text-ink-3">
                      {s.teacher?.name ?? "No teacher"} ·{" "}
                      {plural(s.quiz_attempts, "attempt")}
                    </span>
                  </div>
                  {s.avg_quiz_percent == null ? (
                    <p className="text-xs text-ink-3">No tests taken</p>
                  ) : (
                    <Meter label="Test average" value={s.avg_quiz_percent} />
                  )}
                </li>
              ))}
            </ul>
          ) : (
            <EmptyState icon="📚" title="No subjects linked" />
          )}
        </Panel>

        <Panel
          title="Recent assignments"
          subtitle={`${ins.assignments.published} published · ${ins.assignments.overdue} past due`}
          flush
        >
          {ins.assignments.recent.length ? (
            <ul className="divide-y divide-line">
              {ins.assignments.recent.map((a) => (
                <li
                  key={a.id}
                  className="group relative flex items-center gap-3 px-5 py-3 hover:bg-primary-light/40"
                >
                  <div className="min-w-0 flex-1">
                    <Link
                      href={`/app/assignments/${a.slug ?? a.id}`}
                      className="font-medium text-ink after:absolute after:inset-0 group-hover:underline"
                    >
                      {a.title}
                    </Link>
                    <p className="text-xs text-ink-3">
                      {[a.subject, `Due ${due(a.due_date)}`]
                        .filter(Boolean)
                        .join(" · ")}
                    </p>
                  </div>
                  <span className="text-xs tabular-nums text-ink-2">
                    {a.submitted}/{ins.students.length} in
                  </span>
                  <StatusPill
                    tone={
                      !a.is_published || !a.submitted
                        ? "neutral"
                        : a.submitted > a.graded
                          ? "warning"
                          : "success"
                    }
                  >
                    {!a.is_published
                      ? "Draft"
                      : !a.submitted
                        ? "No hand-ins"
                        : a.submitted > a.graded
                          ? `${a.submitted - a.graded} to grade`
                          : "All graded"}
                  </StatusPill>
                </li>
              ))}
            </ul>
          ) : (
            <EmptyState
              icon="📝"
              title="No assignments yet"
              action={
                <Link
                  href={`/app/assignments/new?class=${encodeURIComponent(decodeURIComponent(id))}`}
                  className={heroPrimary}
                >
                  New assignment
                </Link>
              }
            />
          )}
        </Panel>
      </div>
    </div>
  );
}
