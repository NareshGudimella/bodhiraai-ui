"use client";

import Link from "next/link";
import { EmptyState, PageHero, Panel, StatusPill } from "@/components/kit";
import { usePageData } from "@/components/browser-page";
import type { ClassOverview } from "@/lib/teacher-api";
import { Meter } from "../../admin/admin-kit";
import { pctText, plural } from "../parts";

/** not in legacy (2026-11-29): how each of the teacher's classes is doing. 2026-11-30: loaded in the browser. */
export function ReportsClient() {
  const { data: classes, gate } = usePageData<ClassOverview[]>(
    "/teacher/overview",
    {},
    "reports",
  );
  if (gate) return gate;
  if (!classes) return null;
  const avg = (k: "attendance_30d_percent" | "avg_quiz_percent") => {
    const v = classes.map((c) => c[k]).filter((x): x is number => x != null);
    return v.length
      ? Math.round(v.reduce((n, x) => n + x, 0) / v.length)
      : null;
  };

  return (
    <div className="space-y-6">
      <PageHero
        eyebrow="Insights"
        title="Class reports"
        subtitle="Attendance, test scores and coursework for every class you teach."
        stats={[
          {
            label: "Classes",
            value: classes.length,
            hint: plural(
              classes.reduce((n, c) => n + c.students_count, 0),
              "student",
            ),
          },
          {
            label: "Attendance",
            value: pctText(avg("attendance_30d_percent")),
            hint: "30-day average",
          },
          {
            label: "Test average",
            value: pctText(avg("avg_quiz_percent")),
            hint: "submitted tests",
          },
          {
            label: "To grade",
            value: classes.reduce((n, c) => n + c.pending_grading, 0),
            hint: "across classes",
          },
        ]}
      />
      {classes.length ? (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {classes.map((c) => (
            <Panel
              key={c.id}
              title={
                <Link
                  href={`/app/reports/${c.slug ?? c.id}`}
                  className="hover:underline"
                >
                  {c.label}
                </Link>
              }
              subtitle={plural(c.students_count, "student")}
              action={
                <Link
                  href={`/app/reports/${c.slug ?? c.id}`}
                  className="text-sm font-medium text-primary-dark hover:underline"
                >
                  Open report
                </Link>
              }
            >
              <div className="space-y-3">
                {c.attendance_30d_percent == null ? (
                  <p className="text-xs text-ink-3">
                    No attendance in the last 30 days
                  </p>
                ) : (
                  <Meter
                    label="Attendance, 30 days"
                    value={c.attendance_30d_percent}
                  />
                )}
                {c.avg_quiz_percent == null ? (
                  <p className="text-xs text-ink-3">No tests taken yet</p>
                ) : (
                  <Meter label="Test average" value={c.avg_quiz_percent} />
                )}
              </div>
              <div className="mt-4 flex flex-wrap gap-1.5">
                <StatusPill tone="neutral">
                  {plural(c.open_assignments, "open assignment")}
                </StatusPill>
                {c.pending_grading > 0 && (
                  <StatusPill tone="warning">
                    {c.pending_grading} to grade
                  </StatusPill>
                )}
                {c.subjects_without_teacher > 0 && (
                  <StatusPill tone="danger">
                    {plural(c.subjects_without_teacher, "subject")} without a
                    teacher
                  </StatusPill>
                )}
              </div>
            </Panel>
          ))}
        </div>
      ) : (
        <Panel>
          <EmptyState
            icon="📈"
            title="No classes yet"
            hint="Reports appear once your school assigns you a class."
          />
        </Panel>
      )}
    </div>
  );
}
