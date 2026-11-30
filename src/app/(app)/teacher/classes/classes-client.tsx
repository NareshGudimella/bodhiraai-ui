"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  EmptyState,
  PageHero,
  Segmented,
  heroPrimary,
  heroSecondary,
} from "@/components/kit";
import {
  LoadFailed,
  PageSkeleton,
  usePaywallOn402,
} from "@/components/browser-page";
import type { ClassSummary } from "@/lib/teacher-api";
import { useBrowserData } from "@/lib/use-browser-data";
import { Icon, plural } from "../parts";

const USERS =
  "M7 9a3 3 0 1 0 0-6 3 3 0 0 0 0 6Zm-5 8a5 5 0 0 1 10 0M13.5 3.5a3 3 0 0 1 0 5.5M18 17a5 5 0 0 0-3-4.6";

/** `?year=` narrows to one academic year when the classes span several (not in legacy). 2026-11-30: loaded in the browser. */
export function ClassesClient() {
  const sp = useSearchParams();
  const {
    data: classes,
    error,
    loading,
    reload,
  } = useBrowserData<ClassSummary[]>("/teacher/classes");
  usePaywallOn402(error);
  if (loading) return <PageSkeleton label="Loading classes" />;
  if (error || !classes)
    return (
      <LoadFailed
        error={error}
        what="classes"
        icon="🏫"
        reload={() => void reload()}
      />
    );
  const years = [
    ...new Set(
      classes.map((c) => c.academic_year).filter((y): y is string => !!y),
    ),
  ]
    .sort()
    .reverse();
  const y = sp.get("year");
  const year = y && years.includes(y) ? y : "";
  const shown = classes.filter((c) => !year || c.academic_year === year);
  const students = classes.reduce((n, c) => n + c.students_count, 0);
  const empty = classes.filter((c) => c.students_count === 0).length;
  const largest = classes.toSorted(
    (a, b) => b.students_count - a.students_count,
  )[0];

  return (
    <div className="space-y-6">
      <PageHero
        eyebrow="Teaching"
        title="Classes"
        subtitle="Classes you teach or are class teacher for."
        stats={[
          {
            label: "Classes",
            value: classes.length,
            hint: years.length
              ? `A.Y ${years.join(", ")}`
              : "no academic year set",
          },
          {
            label: "Students",
            value: students,
            hint: classes.length
              ? `≈ ${Math.round(students / classes.length)} per class`
              : "none yet",
          },
          {
            label: "Largest class",
            value: largest ? largest.students_count : "—",
            hint: largest?.label ?? "no classes",
          },
          {
            label: "Without students",
            value: empty,
            hint: empty
              ? plural(empty, "class needs", "classes need") + " a roster"
              : "every class has students",
          },
        ]}
      />

      {years.length > 1 && (
        <div className="flex">
          <Segmented
            label="Academic year"
            items={[
              {
                key: "all",
                href: "/app/classes",
                on: !year,
                label: "All years",
                count: classes.length,
              },
              ...years.map((y) => ({
                key: y,
                href: `/app/classes?year=${encodeURIComponent(y)}`,
                on: year === y,
                label: y,
                count: classes.filter((c) => c.academic_year === y).length,
              })),
            ]}
          />
        </div>
      )}

      {shown.length ? (
        <ul className="grid gap-4 [&>*]:min-w-0 sm:grid-cols-2 xl:grid-cols-3">
          {shown.map((c) => {
            const href = `/app/classes/${c.slug ?? c.id}`;
            return (
              <li
                key={c.id}
                className="group relative flex flex-col rounded-2xl bg-card p-5 shadow-card ring-1 ring-line transition hover:ring-primary"
              >
                <div className="flex items-start gap-3">
                  <span
                    aria-hidden
                    className="grid size-12 shrink-0 place-items-center rounded-xl bg-primary-light text-lg font-semibold text-brand ring-1 ring-line"
                  >
                    {c.grade}
                  </span>
                  <div className="min-w-0 flex-1">
                    <Link
                      href={href}
                      className="block truncate text-[15px] font-semibold text-ink after:absolute after:inset-0 group-hover:underline"
                    >
                      {c.label}
                    </Link>
                    <p className="truncate text-xs text-ink-3">
                      Section {c.section}
                      {c.academic_year ? ` · A.Y ${c.academic_year}` : ""}
                    </p>
                  </div>
                </div>
                <div className="mt-4 flex flex-wrap items-center gap-2 text-xs">
                  <span
                    className={`inline-flex items-center gap-1.5 rounded-md px-2 py-1 ${c.students_count ? "bg-page text-ink-2" : "bg-warning-light font-medium text-warning"}`}
                  >
                    <Icon d={USERS} className="size-3.5" />
                    {c.students_count
                      ? plural(c.students_count, "student")
                      : "No students yet"}
                  </span>
                  {c.class_teacher && (
                    <span className="truncate rounded-md bg-page px-2 py-1 text-ink-2">
                      Class teacher: {c.class_teacher}
                    </span>
                  )}
                </div>
                <div className="mt-auto flex gap-2 pt-4 [&>*]:relative [&>*]:z-10">
                  <Link href={href} className={heroPrimary}>
                    Overview
                  </Link>
                  <Link href={`${href}/attendance`} className={heroSecondary}>
                    Attendance
                  </Link>
                </div>
              </li>
            );
          })}
        </ul>
      ) : (
        <div className="rounded-2xl bg-card shadow-card ring-1 ring-line">
          <EmptyState
            icon="🏫"
            title="No classes assigned yet"
            hint="Your school admin assigns classes to you."
          />
        </div>
      )}
    </div>
  );
}
