"use client";

import Link from "next/link";
import { ProgressRing } from "@/components/charts/ProgressRing";
import {
  EmptyState,
  PageHero,
  Panel,
  StatusPill,
  heroPrimary,
  heroSecondary,
} from "@/components/kit";
import {
  LoadFailed,
  PageSkeleton,
  usePaywallOn402,
} from "@/components/browser-page";
import type { ClassOverview } from "@/lib/teacher-api";
import { useBrowserData } from "@/lib/use-browser-data";
import { PctPill, pctText, plural } from "../parts";

/** not in legacy (2026-11-29): today's register for each class the teacher teaches. 2026-11-30: loaded in the browser. */
export function AttendanceClient() {
  const {
    data: classes,
    error,
    loading,
    reload,
  } = useBrowserData<ClassOverview[]>("/teacher/overview");
  usePaywallOn402(error);
  if (loading) return <PageSkeleton label="Loading attendance" />;
  if (error || !classes)
    return (
      <LoadFailed
        error={error}
        what="attendance"
        icon="✅"
        reload={() => void reload()}
      />
    );
  const withStudents = classes.filter((c) => c.students_count > 0);
  const marked = withStudents.filter((c) => c.marked_today).length;
  const rates = classes
    .map((c) => c.attendance_30d_percent)
    .filter((v): v is number => v != null);
  const avg = rates.length
    ? Math.round(rates.reduce((n, v) => n + v, 0) / rates.length)
    : null;
  const today = new Intl.DateTimeFormat("en-IN", {
    weekday: "long",
    day: "numeric",
    month: "long",
    timeZone: "Asia/Kolkata",
  }).format(new Date());
  const first = withStudents.find((c) => !c.marked_today);

  return (
    <div className="space-y-6">
      <PageHero
        eyebrow={today}
        title="Attendance"
        subtitle={
          withStudents.length
            ? marked === withStudents.length
              ? "Every register is marked for today."
              : `${plural(withStudents.length - marked, "register")} still to mark today.`
            : "No classes with students yet."
        }
        actions={
          first && (
            <Link
              href={`/app/classes/${first.slug ?? first.id}/attendance`}
              className={heroPrimary}
            >
              Mark {first.label}
            </Link>
          )
        }
        stats={[
          {
            label: "Marked today",
            value: `${marked}/${withStudents.length}`,
            hint: "registers",
          },
          {
            label: "30-day attendance",
            value: pctText(avg),
            hint: "average across classes",
          },
          {
            label: "Classes",
            value: classes.length,
            hint: plural(
              classes.reduce((n, c) => n + c.students_count, 0),
              "student",
            ),
          },
        ]}
        aside={
          <ProgressRing
            value={
              withStudents.length
                ? Math.round((marked / withStudents.length) * 100)
                : null
            }
            label="Registers marked"
            caption="today"
            size={76}
          />
        }
      />

      {classes.length ? (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {classes.map((c) => {
            const href = `/app/classes/${c.slug ?? c.id}/attendance`;
            return (
              <Panel
                key={c.id}
                title={c.label}
                subtitle={[
                  c.academic_year && `A.Y ${c.academic_year}`,
                  c.is_class_teacher ? "Class teacher" : "Subject teacher",
                ]
                  .filter(Boolean)
                  .join(" · ")}
                action={
                  <StatusPill
                    tone={
                      c.marked_today
                        ? "success"
                        : c.students_count
                          ? "warning"
                          : "neutral"
                    }
                  >
                    {c.marked_today
                      ? "Marked"
                      : c.students_count
                        ? "Not marked"
                        : "No students"}
                  </StatusPill>
                }
              >
                <dl className="grid grid-cols-2 gap-3 text-sm">
                  <div>
                    <dt className="text-xs text-ink-3">Students</dt>
                    <dd className="font-semibold tabular-nums text-ink">
                      {c.students_count}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs text-ink-3">Last 30 days</dt>
                    <dd>
                      <PctPill value={c.attendance_30d_percent} />
                    </dd>
                  </div>
                </dl>
                <div className="mt-4 flex gap-2">
                  <Link
                    href={href}
                    className={c.marked_today ? heroSecondary : heroPrimary}
                  >
                    {c.marked_today ? "Review today" : "Take attendance"}
                  </Link>
                  <Link
                    href={`/app/reports/${c.slug ?? c.id}`}
                    className={heroSecondary}
                  >
                    Trend
                  </Link>
                </div>
              </Panel>
            );
          })}
        </div>
      ) : (
        <Panel>
          <EmptyState
            icon="✅"
            title="No classes assigned yet"
            hint="Your school admin assigns classes to you."
          />
        </Panel>
      )}
    </div>
  );
}
