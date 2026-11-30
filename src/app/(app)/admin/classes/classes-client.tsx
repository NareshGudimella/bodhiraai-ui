"use client";

import Form from "next/form";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { CHART_COLORS } from "@/components/charts/scale";
import { SearchField } from "@/components/list-tools";
import { ModalButton } from "@/components/kit-dialog";
import {
  EmptyState,
  PageHero,
  Panel,
  Segmented,
  heroPrimary,
  heroSecondary,
} from "@/components/kit";
import {
  LoadFailed,
  PageSkeleton,
  usePaywallOn402,
} from "@/components/browser-page";
import { useShell } from "@/components/client-shell";
import type { adminApi } from "@/lib/admin-api";
import type { Branch } from "@/lib/super-api";
import { useBrowserData } from "@/lib/use-browser-data";
import { Meter, plural } from "../admin-kit";
import { CreateClassForm } from "./create-class-form";

const TEACHER = [
  ["", "All"],
  ["assigned", "With class teacher"],
  ["none", "No class teacher"],
] as const;

type ClassRow = Awaited<ReturnType<typeof adminApi.classes>>[number];

/** 2026-11-30: loaded in the browser from the API (not in legacy). */
export function ClassesClient() {
  const searchParams = useSearchParams();
  const { user: me } = useShell();
  const {
    data: classes,
    error,
    loading,
    reload,
  } = useBrowserData<ClassRow[]>("/admin/classes");
  const { data: teacherRows, loading: teachersLoading } = useBrowserData<
    { id: number; name: string }[]
  >("/admin/users", { role: "teacher", per_page: 100 });
  // Branch choices: the admin's own; a branch manager is pinned to its branch by the API.
  const { data: branchData, loading: branchesLoading } = useBrowserData<{
    branches: Branch[];
  }>(me?.role === "admin" ? "/admin/branches" : null);
  usePaywallOn402(error);
  if (loading || teachersLoading || branchesLoading || !me)
    return <PageSkeleton label="Loading classes" />;
  if (error || !classes)
    return (
      <LoadFailed
        error={error}
        what="classes"
        icon="🏫"
        reload={() => void reload()}
      />
    );
  const teachers = { users: teacherRows ?? [] };
  const branches = branchData?.branches ?? [];
  const sp = {
    teacher: searchParams.get("teacher"),
    branch: searchParams.get("branch"),
    q: searchParams.get("q"),
    grade: searchParams.get("grade"),
  };
  // Legacy class-form default: date('Y').'-'.substr(date('Y')+1, -2)
  const year = new Date().getFullYear();
  const defaultYear = `${year}-${String(year + 1).slice(-2)}`;

  // not in legacy: list filters in the URL (on the loaded list; the API has no class filters).
  const teacher =
    sp.teacher === "assigned" || sp.teacher === "none" ? sp.teacher : "";
  const branch = sp.branch ?? "";
  const byTeacher = (c: (typeof classes)[number], t: string) =>
    !t || (t === "none") === !c.class_teacher;
  const byBranch = (c: (typeof classes)[number]) =>
    !branch ||
    (branch === "none" ? !c.branch_id : String(c.branch_id) === branch);
  const q = sp.q ? sp.q.trim().toLowerCase() : "";
  const shown = classes.filter(
    (c) =>
      byTeacher(c, teacher) &&
      byBranch(c) &&
      (!q || `${c.label} ${c.class_teacher ?? ""}`.toLowerCase().includes(q)),
  );
  // not in legacy (2026-11-29): grades 1–10 (and any other grade in use), then sections.
  const order = (x: string, y: string) =>
    (Number(x) || 99) - (Number(y) || 99) || x.localeCompare(y);
  const allGrades = [
    ...new Set([
      ...Array.from({ length: 10 }, (_, i) => String(i + 1)),
      ...classes.map((c) => c.grade),
    ]),
  ].sort(order);
  const grade = sp.grade && allGrades.includes(sp.grade) ? sp.grade : "";
  const grades = [...new Set(shown.map((c) => c.grade))].sort(order);
  const href = (next: Record<string, string>) => {
    const p = new URLSearchParams({
      ...(teacher && { teacher }),
      ...(branch && { branch }),
      ...(q && { q }),
      ...(grade && { grade }),
      ...next,
    });
    for (const [k, v] of [...p]) if (!v) p.delete(k);
    return `/app/classes${p.size ? `?${p}` : ""}`;
  };

  const students = classes.reduce((n, c) => n + c.students_count, 0);
  const subjects = classes.reduce((n, c) => n + c.subjects_count, 0);
  const noTeacher = classes.filter((c) => !c.class_teacher).length;
  const years = [
    ...new Set(
      classes.map((c) => c.academic_year).filter((y): y is string => !!y),
    ),
  ].sort();
  const empty = classes.filter((c) => !c.students_count).length;

  const newClass = (cls: string, forGrade?: string) => (
    <ModalButton
      label={forGrade ? `+ Add section to Grade ${forGrade}` : "+ New class"}
      title={forGrade ? `New section in Grade ${forGrade}` : "New class"}
      description="Create the class, then add students and subjects to it."
      className={cls}
    >
      <CreateClassForm
        teachers={teachers.users.map((t) => ({ id: t.id, name: t.name }))}
        defaultYear={defaultYear}
        branches={branches}
        defaultGrade={forGrade}
      />
    </ModalButton>
  );

  return (
    <div className="space-y-6">
      <PageHero
        eyebrow="Academics"
        title="Classes"
        subtitle="Every class and section, with its class teacher, students and subjects."
        actions={
          <>
            <Link href="/app/analytics" className={heroSecondary}>
              Class analytics
            </Link>
            {newClass(heroPrimary)}
          </>
        }
        stats={[
          {
            label: "Classes",
            value: classes.length,
            hint: years.length
              ? years.join(", ")
              : classes.length
                ? "no academic year set"
                : "create the first one",
          },
          {
            label: "Students enrolled",
            value: students,
            hint: classes.length
              ? `≈ ${Math.round(students / classes.length)} per class`
              : undefined,
          },
          {
            label: "Registers today",
            value: `${classes.filter((c) => c.marked_today).length}/${classes.length}`,
            hint: `${plural(subjects, "subject")} linked across classes`,
          },
          {
            label: "Need attention",
            value: noTeacher + empty,
            hint:
              noTeacher + empty
                ? `${plural(noTeacher, "class", "classes")} without a teacher · ${empty} empty`
                : "every class is staffed",
          },
        ]}
      />

      {classes.length > 0 && (
        <div className="flex flex-wrap items-center gap-2">
          <Form action="/app/classes" role="search" className="min-w-56 flex-1">
            {teacher && <input type="hidden" name="teacher" value={teacher} />}
            {branch && <input type="hidden" name="branch" value={branch} />}
            {grade && <input type="hidden" name="grade" value={grade} />}
            <SearchField
              value={q}
              placeholder="Find a class or teacher"
              label="Find a class"
              clearHref={href({ q: "" })}
            />
          </Form>
          <Segmented
            label="Class teacher"
            items={TEACHER.map(([v, label]) => ({
              key: v || "all",
              href: href({ teacher: v }),
              on: teacher === v,
              label,
              count: classes.filter((c) => byTeacher(c, v) && byBranch(c))
                .length,
            }))}
          />
          {branches.length > 0 && (
            <Segmented
              label="Branch"
              items={[
                ["", "All branches"],
                ...branches.map((b) => [String(b.id), b.name]),
                ["none", "Whole institution"],
              ].map(([v, label]) => ({
                key: v || "all",
                href: href({ branch: v }),
                on: branch === v,
                label,
                count: classes.filter(
                  (c) =>
                    byTeacher(c, teacher) &&
                    (!v ||
                      (v === "none"
                        ? !c.branch_id
                        : String(c.branch_id) === v)),
                ).length,
              }))}
            />
          )}
        </div>
      )}

      {classes.length > 0 && (
        <nav
          aria-label="Grade"
          className="flex flex-wrap items-center gap-1.5 rounded-2xl bg-card p-3 shadow-card ring-1 ring-line"
        >
          <span className="mr-1 text-xs text-ink-3">Grade</span>
          {["", ...allGrades].map((g) => {
            const n = shown.filter((c) => !g || c.grade === g).length;
            const on = grade === g;
            return (
              <Link
                key={g || "all"}
                href={href({ grade: g })}
                aria-current={on ? "true" : undefined}
                className={`inline-flex min-w-9 items-center justify-center gap-1 rounded-lg px-2.5 py-1 text-xs font-medium ring-1 ring-inset transition ${on ? "bg-ink text-card ring-ink" : n ? "bg-card text-ink ring-line hover:bg-page" : "bg-card text-ink-3/60 ring-line/60"}`}
              >
                {g || "All"}
                {n > 0 && (
                  <span className={on ? "text-card/70" : "text-ink-3"}>
                    {n}
                  </span>
                )}
              </Link>
            );
          })}
        </nav>
      )}

      {grade ? (
        <section aria-label={`Grade ${grade}`} className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="flex items-baseline gap-2 text-base font-semibold text-ink">
              Grade {grade}
              <span className="text-xs font-normal text-ink-3">
                {plural(
                  shown.filter((c) => c.grade === grade).length,
                  "section",
                )}{" "}
                ·{" "}
                {plural(
                  shown
                    .filter((c) => c.grade === grade)
                    .reduce((n, c) => n + c.students_count, 0),
                  "student",
                )}
              </span>
            </h2>
            {newClass(heroSecondary, grade)}
          </div>
          {shown.some((c) => c.grade === grade) ? (
            <ul className="grid gap-4 md:grid-cols-2 2xl:grid-cols-3">
              {shown
                .filter((c) => c.grade === grade)
                .sort((x, y) => x.section.localeCompare(y.section))
                .map((c) => (
                  <ClassCard key={c.id} c={c} />
                ))}
            </ul>
          ) : (
            <Panel>
              <EmptyState
                icon="🏫"
                title={`No sections in Grade ${grade} yet`}
                hint="Add the first section, for example A."
                action={newClass(heroPrimary, grade)}
              />
            </Panel>
          )}
        </section>
      ) : shown.length ? (
        <Panel
          title="Grades & sections"
          subtitle={`${plural(grades.length, "grade")} · ${plural(shown.length, "section")} · ${plural(
            shown.reduce((n, c) => n + c.students_count, 0),
            "student",
          )}`}
          flush
        >
          <div className="overflow-x-auto">
            <table className="data-table min-w-2xl">
              <thead>
                <tr>
                  <th className="w-28">Grade</th>
                  <th>Sections</th>
                  <th className="num">Students</th>
                  <th className="num">Attendance</th>
                  <th className="num">Test avg</th>
                  <th>
                    <span className="sr-only">Open</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {grades.map((g) => {
                  const list = shown
                    .filter((c) => c.grade === g)
                    .sort((x, y) => x.section.localeCompare(y.section));
                  const avg = (
                    k: "attendance_30d_percent" | "avg_quiz_percent",
                  ) => {
                    const v = list
                      .map((c) => c[k])
                      .filter((x): x is number => typeof x === "number");
                    return v.length
                      ? `${Math.round(v.reduce((n, x) => n + x, 0) / v.length)}%`
                      : "–";
                  };
                  return (
                    <tr key={g}>
                      <td>
                        <Link
                          href={href({ grade: g })}
                          className="font-semibold text-ink hover:underline"
                        >
                          Grade {g}
                        </Link>
                      </td>
                      <td>
                        <div className="flex flex-wrap gap-1.5">
                          {list.map((c) => {
                            const issue =
                              !c.class_teacher ||
                              !c.students_count ||
                              !c.subjects_count ||
                              !!c.subjects_without_teacher;
                            return (
                              <Link
                                key={c.id}
                                href={`/app/classes/${c.slug ?? c.id}`}
                                title={`${c.label} · ${c.class_teacher ?? "no class teacher"}`}
                                className={`inline-flex items-center gap-1.5 rounded-lg px-2 py-1 text-xs ring-1 ring-inset transition hover:bg-page ${issue ? "ring-warning/40" : "ring-line"}`}
                              >
                                <span className="font-semibold text-ink">
                                  {c.section}
                                </span>
                                <span className="text-ink-3">
                                  {c.students_count}
                                </span>
                                {issue && (
                                  <span
                                    aria-label="needs attention"
                                    className="size-1.5 rounded-full bg-warning"
                                  />
                                )}
                              </Link>
                            );
                          })}
                        </div>
                      </td>
                      <td className="num">
                        {list.reduce((n, c) => n + c.students_count, 0)}
                      </td>
                      <td className="num">{avg("attendance_30d_percent")}</td>
                      <td className="num">{avg("avg_quiz_percent")}</td>
                      <td className="text-right">
                        <Link
                          href={href({ grade: g })}
                          className="text-sm font-medium text-primary-dark hover:underline"
                        >
                          Open →
                        </Link>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <p className="border-t border-line px-5 py-3 text-xs text-ink-3">
            Each chip is a section with its student count; an amber dot means it
            needs attention (no class teacher, students or subjects).
          </p>
        </Panel>
      ) : (
        <Panel>
          {classes.length ? (
            <EmptyState
              icon="🔎"
              title="No classes match"
              action={
                <Link href="/app/classes" className={heroSecondary}>
                  Show all classes
                </Link>
              }
            />
          ) : (
            <EmptyState
              icon="🏫"
              title="No classes yet"
              hint="Create a class, then enrol students and link subjects."
              action={newClass(heroPrimary)}
            />
          )}
        </Panel>
      )}
    </div>
  );
}

/** not in legacy (2026-11-29): one class at a glance, with what needs doing. */
function ClassCard({ c }: { c: ClassRow }) {
  const href = `/app/classes/${c.slug ?? c.id}`;
  const issues = [
    !c.class_teacher && "No class teacher",
    !c.students_count && "No students",
    !c.subjects_count && "No subjects",
    !!c.subjects_without_teacher &&
      `${plural(c.subjects_without_teacher, "subject")} without a teacher`,
  ].filter(Boolean) as string[];
  return (
    <li className="group relative flex flex-col rounded-2xl bg-card p-5 shadow-card ring-1 ring-line transition hover:ring-primary/40">
      <div className="flex items-start gap-3">
        <span
          aria-hidden
          className="grid size-11 shrink-0 place-items-center rounded-xl bg-primary-light text-sm font-semibold text-brand ring-1 ring-line"
        >
          {c.label
            .replace(/^(grade|class)\s*/i, "")
            .split(/\s*-\s*/)
            .join("")}
        </span>
        <div className="min-w-0 flex-1">
          <Link
            href={href}
            className="font-semibold text-ink after:absolute after:inset-0 hover:underline"
          >
            {c.label}
          </Link>
          <p className="truncate text-xs text-ink-3">
            {[c.academic_year, c.branch?.name].filter(Boolean).join(" · ") ||
              "No academic year"}
          </p>
        </div>
        {c.marked_today !== undefined && (
          <span
            className={`shrink-0 rounded-full px-2 py-0.5 text-[11px] font-medium ring-1 ring-inset ${c.marked_today ? "bg-success/10 text-success ring-success/25" : "bg-page text-ink-3 ring-line"}`}
          >
            {c.marked_today ? "Register taken" : "No register today"}
          </span>
        )}
      </div>
      <p className="mt-3 text-[13px] text-ink-2">
        {c.class_teacher ? (
          <>
            Class teacher{" "}
            <span className="font-medium text-ink">{c.class_teacher}</span>
          </>
        ) : (
          <span className="font-medium text-warning">No class teacher</span>
        )}
      </p>
      <dl className="mt-3 grid grid-cols-4 divide-x divide-line rounded-xl bg-page text-center ring-1 ring-line">
        {(
          [
            ["Students", c.students_count],
            ["Subjects", c.subjects_count],
            ["Open work", c.open_assignments ?? 0],
            ["To grade", c.pending_grading ?? 0],
          ] as const
        ).map(([k, v]) => (
          <div key={k} className="px-1 py-2">
            <dd
              className={`text-base font-semibold tabular-nums ${k === "To grade" && v ? "text-warning" : "text-ink"}`}
            >
              {v}
            </dd>
            <dt className="text-[11px] text-ink-3">{k}</dt>
          </div>
        ))}
      </dl>
      {c.attendance_30d_percent !== undefined && (
        <div className="mt-4 grid grid-cols-2 gap-4">
          <Meter
            label={
              c.attendance_30d_percent == null
                ? "Attendance · none"
                : "Attendance (30 days)"
            }
            value={c.attendance_30d_percent ?? 0}
            color={CHART_COLORS[2]}
          />
          <Meter
            label={
              c.avg_quiz_percent == null
                ? "Test average · none"
                : "Test average"
            }
            value={c.avg_quiz_percent ?? 0}
            color={CHART_COLORS[1]}
          />
        </div>
      )}
      <div aria-hidden className="min-h-3 flex-1" />
      {issues.length > 0 ? (
        <p className="mt-3 flex flex-wrap gap-1.5">
          {issues.map((i) => (
            <span
              key={i}
              className="rounded-full bg-warning/10 px-2 py-0.5 text-[11px] font-medium text-warning ring-1 ring-inset ring-warning/25"
            >
              {i}
            </span>
          ))}
        </p>
      ) : (
        <p className="mt-3 text-[11px] font-medium text-success">
          Fully set up
        </p>
      )}
    </li>
  );
}
