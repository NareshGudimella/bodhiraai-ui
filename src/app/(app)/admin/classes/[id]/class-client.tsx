"use client";

import Form from "next/form";
import Link from "next/link";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { Avatar } from "@/components/avatar";
import { ModalButton } from "@/components/kit-dialog";
import {
  EmptyState,
  PageHero,
  Panel,
  Segmented,
  StatusPill,
  Trail,
  heroPrimary,
  heroSecondary,
} from "@/components/kit";
import { SearchField } from "@/components/list-tools";
import { UiIcon } from "@/components/ui-icon";
import {
  LoadFailed,
  PageSkeleton,
  usePaywallOn402,
} from "@/components/browser-page";
import type { adminApi, ClassInsights } from "@/lib/admin-api";
import { BrowserApiError, browserApi } from "@/lib/browser-api";
import { useBrowserData } from "@/lib/use-browser-data";
import { DeleteButton } from "@/components/delete-button";
import { useShell } from "@/components/client-shell";
import { deleteClasses } from "@/lib/admin-actions";
import { CHART_COLORS } from "@/components/charts/scale";
import { ProgressRing } from "@/components/charts/ProgressRing";
import { Meter, plural } from "../../admin-kit";
import {
  EditClassForm,
  EnrolForm,
  LinkSubjectForm,
  SubjectTeacherForm,
} from "./class-forms";

const [, BLUE, GREEN] = CHART_COLORS;
const smallBtn =
  "rounded-lg px-2.5 py-1 text-xs font-medium text-ink-2 ring-1 ring-line transition hover:bg-page hover:text-ink";
const removeBtn =
  "rounded-lg px-2.5 py-1 text-xs font-medium text-ink-2 ring-1 ring-line transition hover:bg-danger-light hover:text-danger";
const pctText = (v: number | null | undefined) => (v == null ? "–" : `${v}%`);
const tone = (v: number | null) =>
  (v == null
    ? "neutral"
    : v >= 75
      ? "success"
      : v >= 50
        ? "warning"
        : "danger") as "neutral" | "success" | "warning" | "danger";
const shortDay = (iso: string) =>
  new Intl.DateTimeFormat("en-IN", {
    day: "numeric",
    month: "short",
    timeZone: "UTC",
  }).format(new Date(`${iso}T00:00:00Z`));
const dueText = (iso: string | null) =>
  iso
    ? new Intl.DateTimeFormat("en-IN", {
        day: "numeric",
        month: "short",
        timeZone: "Asia/Kolkata",
      }).format(new Date(iso))
    : "No due date";
const DAY = 86_400_000;
/** "Today", "3 days ago", "12 Mar 2026" (a copy of people/insights.tsx `since`, which pulls in a server-only import). */
function since(iso: string | null | undefined): string | null {
  if (!iso) return null;
  const days = Math.floor((Date.now() - new Date(iso).getTime()) / DAY);
  if (days < 1) return "Today";
  if (days === 1) return "Yesterday";
  if (days < 30) return `${days} days ago`;
  return new Intl.DateTimeFormat("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "Asia/Kolkata",
  }).format(new Date(iso));
}
const SORTS: Record<
  string,
  [
    string,
    (
      a: ClassInsights["students"][number],
      b: ClassInsights["students"][number],
    ) => number,
  ]
> = {
  roll: ["Roll no.", () => 0],
  name: ["Name", (a, b) => a.name.localeCompare(b.name)],
  quiz: [
    "Test average",
    (a, b) => (b.avg_quiz_percent ?? -1) - (a.avg_quiz_percent ?? -1),
  ],
  attendance: [
    "Attendance",
    (a, b) =>
      (b.attendance_30d_percent ?? -1) - (a.attendance_30d_percent ?? -1),
  ],
};

type Detail = Awaited<ReturnType<typeof adminApi.class>>;
type Options = Awaited<ReturnType<typeof adminApi.classOptions>>;

/**
 * One class (2026-11-29: tabs with attendance, each student's standing, subjects with
 * their teachers and performance, and coursework; class teacher and year editable).
 * 2026-11-30: loaded and saved in the browser straight from the API, not by the web server.
 */
export function AdminClassClient() {
  const router = useRouter();
  const { user: me } = useShell();
  const { id = "" } = useParams<{ id: string }>();
  const sp = useSearchParams();
  // not in legacy (2026-12-22): a section opens on its students.
  const tab =
    sp.get("tab") === "overview" || sp.get("tab") === "subjects"
      ? (sp.get("tab") as "overview" | "subjects")
      : "students";
  const isNew = sp.get("new") === "1";
  const q = (sp.get("q") ?? "").trim();
  const sortParam = sp.get("sort") ?? "";
  const sort = sortParam in SORTS ? sortParam : "roll";
  const path = `/admin/classes/${encodeURIComponent(id)}`;
  const { data: detail, error, loading, reload } = useBrowserData<Detail>(path);
  const {
    data: options,
    loading: optionsLoading,
    reload: reloadOptions,
  } = useBrowserData<Options>(`${path}/options`);
  const {
    data: ins,
    loading: insLoading,
    reload: reloadInsights,
  } = useBrowserData<ClassInsights>(`${path}/insights`);
  const [writeError, setWriteError] = useState<string | null>(null);
  const slug = detail?.class.slug;
  // Old numeric links go to the slug URL (the server version answered 308).
  useEffect(() => {
    if (slug && /^\d+$/.test(id))
      router.replace(
        `/app/classes/${encodeURIComponent(slug)}${tab === "students" ? "" : `?tab=${tab}`}`,
      );
  }, [slug, id, tab, router]);
  usePaywallOn402(error);
  if (loading || optionsLoading || insLoading)
    return <PageSkeleton label="Loading class" />;
  if (error || !detail || !options)
    return (
      <LoadFailed
        error={error}
        what="Class"
        icon="🏫"
        reload={() => void reload()}
      />
    );
  const { class: c, students, subjects } = detail;
  const saved = () => {
    void reload();
    void reloadOptions();
    void reloadInsights();
  };
  const remove = async (url: string) => {
    setWriteError(null);
    try {
      await browserApi(url, { method: "DELETE" });
      saved();
    } catch (e) {
      setWriteError(
        e instanceof BrowserApiError
          ? e.message
          : "Something went wrong. Try again.",
      );
    }
  };
  const base = `/app/classes/${c.slug ?? c.id}`;
  // not in legacy (2026-12-22): the import, filled in for this section.
  const upload = `/app/students/import?${new URLSearchParams({
    class: String(c.slug ?? c.id),
    grade: c.grade,
    section: c.section,
    ...(c.academic_year && { year: c.academic_year }),
    ...(c.branch && { branch: c.branch.name }),
  })}`;
  const teacherName = new Map(options.teachers.map((t) => [t.id, t.name]));
  const taught = subjects.filter((s) => s.teacher_id).length;
  const coverage = subjects.length
    ? Math.round((taught / subjects.length) * 100)
    : null;
  const a = ins?.assignments;

  const enrol = (cls: string, label = "+ Add student") =>
    options.available_students.length > 0 && (
      <ModalButton
        label={label}
        title="Add a student"
        description={`Enrol a student in ${c.label}.`}
        className={cls}
      >
        <EnrolForm
          classId={c.id}
          students={options.available_students}
          onSaved={saved}
        />
      </ModalButton>
    );
  const link = (cls: string, label = "+ Link subject") =>
    options.available_subjects.length > 0 && (
      <ModalButton
        label={label}
        title="Link a subject"
        description={`Add a subject to ${c.label} and choose its teacher.`}
        className={cls}
      >
        <LinkSubjectForm
          classId={c.id}
          subjects={options.available_subjects}
          teachers={options.teachers}
          onSaved={saved}
        />
      </ModalButton>
    );
  const edit = (
    <ModalButton
      label="Edit class"
      title={`Edit ${c.label}`}
      description="Grade and section stay as they are; they make the class's name."
      className={heroSecondary}
    >
      <EditClassForm
        classId={c.id}
        teachers={options.teachers}
        teacherId={c.class_teacher_id ?? null}
        year={c.academic_year}
        onSaved={saved}
      />
    </ModalButton>
  );

  return (
    <div className="space-y-6">
      <Trail
        items={[{ href: "/app/classes", label: "Classes" }, { label: c.label }]}
      />
      <PageHero
        eyebrow="Class"
        title={c.label}
        icon="🏫"
        chips={[
          ...(c.academic_year
            ? [{ label: c.academic_year, tone: "brand" as const }]
            : []),
          ...(c.branch
            ? [{ label: c.branch.name, tone: "outline" as const }]
            : []),
          c.class_teacher
            ? { label: "Class teacher assigned", tone: "success" as const }
            : { label: "No class teacher", tone: "warning" as const },
        ]}
        details={[
          [
            "Class teacher",
            c.class_teacher ?? <span className="text-ink-3">Unassigned</span>,
          ],
          [
            "Academic year",
            c.academic_year ?? <span className="text-ink-3">Not set</span>,
          ],
        ]}
        actions={
          <>
            {edit}
            {link(heroSecondary)}
            {enrol(heroSecondary)}
            <Link href={upload} className={heroPrimary}>
              Upload students
            </Link>
            <DeleteButton
              action={() => deleteClasses([c.id])}
              force={
                me?.role === "admin"
                  ? {
                      action: () => deleteClasses([c.id], true),
                      warning: `Delete ${c.label} with all its attendance, homework and notes?`,
                    }
                  : undefined
              }
              confirmText={`Delete ${c.label}? Its ${plural(students.length, "student")} stay in your institution; they only leave this section.`}
              onDone={() => router.push("/app/classes")}
              className="rounded-lg bg-card px-3 py-2 text-sm font-medium text-danger ring-1 ring-danger/30 transition hover:bg-danger/10 disabled:opacity-50"
            >
              Delete section
            </DeleteButton>
          </>
        }
        stats={[
          {
            label: "Students",
            value: students.length,
            hint: options.available_students.length
              ? `${options.available_students.length} more can be added`
              : "everyone is enrolled",
          },
          {
            label: "Attendance (14 days)",
            value: pctText(ins?.attendance_14d_percent),
            hint: ins?.attendance_14d.some((d) => d.marked)
              ? `${ins.attendance_14d.filter((d) => d.marked).length} days marked`
              : "not marked yet",
          },
          {
            label: "Test average",
            value: pctText(ins?.avg_quiz_percent),
            hint: "students' average",
          },
          {
            label: "Assignments",
            value: a?.published ?? 0,
            hint: a?.overdue ? `${a.overdue} past due` : "published",
          },
        ]}
        aside={
          <ProgressRing
            value={coverage}
            label="Subjects with a teacher"
            caption={`${taught} of ${subjects.length}`}
            size={76}
            color={GREEN}
          />
        }
      />

      {isNew && (
        <div className="flex flex-wrap items-center gap-3 rounded-2xl bg-success/10 px-5 py-4 ring-1 ring-success/25">
          <p className="min-w-0 flex-1 text-sm text-ink-2">
            <strong className="font-semibold text-ink">
              {c.label} is ready
            </strong>
            {subjects.length
              ? ` with ${plural(subjects.length, "subject")} from the syllabus.`
              : "."}{" "}
            Now add its students: upload them from a spreadsheet, or add them
            one by one.
          </p>
          <Link href={upload} className={heroPrimary}>
            Upload students
          </Link>
        </div>
      )}

      {writeError && (
        <p
          role="alert"
          className="rounded-lg bg-danger-light px-3 py-2 text-sm font-medium text-danger ring-1 ring-inset ring-danger/25"
        >
          {writeError}
        </p>
      )}

      <Segmented
        label="Class sections"
        items={[
          {
            key: "students",
            href: base,
            on: tab === "students",
            label: "Students",
            count: students.length,
          },
          {
            key: "subjects",
            href: `${base}?tab=subjects`,
            on: tab === "subjects",
            label: "Subjects",
            count: subjects.length,
          },
          {
            key: "overview",
            href: `${base}?tab=overview`,
            on: tab === "overview",
            label: "Overview",
          },
        ]}
      />

      {tab === "overview" && ins && <Overview ins={ins} base={base} />}

      {tab === "students" && (
        <Panel
          title="Students"
          subtitle={
            students.length
              ? `${plural(students.length, "student")} enrolled · attendance over 30 days`
              : undefined
          }
          flush
          action={
            enrol(`${heroSecondary} py-1.5`, "+ Add") ||
            (students.length > 0 && (
              <span className="text-xs text-ink-3">
                Every student is in this class.
              </span>
            ))
          }
        >
          {students.length ? (
            <>
              <Form
                action={base}
                className="flex flex-wrap items-center gap-2 border-b border-line px-5 py-3"
              >
                <input type="hidden" name="tab" value="students" />
                <span className="min-w-56 flex-1">
                  <SearchField
                    value={q}
                    placeholder="Find a student"
                    label="Find a student"
                    clearHref={`${base}?tab=students${sort !== "roll" ? `&sort=${sort}` : ""}`}
                  />
                </span>
                <nav
                  aria-label="Sort students"
                  className="flex items-center gap-1 text-xs"
                >
                  <span className="text-ink-3">Sort</span>
                  {Object.entries(SORTS).map(([k, [label]]) => (
                    <Link
                      key={k}
                      href={`${base}?tab=students&sort=${k}${q ? `&q=${encodeURIComponent(q)}` : ""}`}
                      aria-current={sort === k ? "true" : undefined}
                      className={`rounded-full px-2.5 py-1 font-medium ring-1 ring-inset ${sort === k ? "bg-ink text-card ring-ink" : "text-ink-2 ring-line hover:text-ink"}`}
                    >
                      {label}
                    </Link>
                  ))}
                </nav>
              </Form>
              <StudentsTable
                rows={(ins?.students ?? [])
                  .filter(
                    (s) => !q || s.name.toLowerCase().includes(q.toLowerCase()),
                  )
                  .sort(SORTS[sort][1])}
                onRemove={(studentId) =>
                  void remove(`/admin/classes/${c.id}/students/${studentId}`)
                }
              />
            </>
          ) : (
            <EmptyState
              icon="🧑‍🎓"
              title="No students enrolled"
              hint={
                options.available_students.length
                  ? "Add students to this class."
                  : "Every student in the school is already in this class."
              }
              action={enrol(heroPrimary)}
            />
          )}
        </Panel>
      )}

      {tab === "subjects" &&
        (subjects.length ? (
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-sm text-ink-2">
                {plural(subjects.length, "subject")} · {taught} with a teacher
              </p>
              {link(`${heroSecondary} py-1.5`, "+ Link subject")}
            </div>
            <ul className="grid gap-4 md:grid-cols-2 2xl:grid-cols-3">
              {subjects.map((s) => {
                const m = ins?.subjects.find((x) => x.id === s.id);
                return (
                  <li
                    key={s.id}
                    className="flex flex-col rounded-2xl bg-card p-5 shadow-card ring-1 ring-line"
                  >
                    <div className="flex items-start gap-3">
                      <span
                        aria-hidden
                        className="grid size-11 shrink-0 place-items-center rounded-xl text-xl ring-1 ring-line"
                        style={{
                          background: `color-mix(in srgb, ${s.icon && m?.color ? m.color : "var(--primary)"} 14%, var(--card))`,
                        }}
                      >
                        {s.icon ?? "📘"}
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="truncate font-semibold text-ink">
                          {s.name}
                        </p>
                        <p className="mt-0.5 text-xs">
                          {s.teacher_id ? (
                            <span className="text-ink-2">
                              {teacherName.get(s.teacher_id) ??
                                `Teacher #${s.teacher_id}`}
                            </span>
                          ) : (
                            <span className="font-medium text-warning">
                              No teacher yet
                            </span>
                          )}
                        </p>
                      </div>
                    </div>
                    {m && (
                      <>
                        <p className="mt-4 grid grid-cols-3 gap-2 text-center text-xs text-ink-3">
                          <span>
                            <strong className="block text-base font-semibold text-ink">
                              {m.chapters}
                            </strong>
                            chapters
                          </span>
                          <span>
                            <strong className="block text-base font-semibold text-ink">
                              {m.lessons}
                            </strong>
                            lessons
                          </span>
                          <span>
                            <strong className="block text-base font-semibold text-ink">
                              {m.quizzes}
                            </strong>
                            tests
                          </span>
                        </p>
                        <div className="mt-4">
                          <Meter
                            label={
                              m.quiz_attempts
                                ? `Class test average · ${plural(m.quiz_attempts, "attempt")}`
                                : "No test attempts yet"
                            }
                            value={m.avg_quiz_percent ?? 0}
                            color={BLUE}
                          />
                        </div>
                      </>
                    )}
                    <div aria-hidden className="min-h-4 flex-1" />
                    <div className="flex flex-wrap gap-2 border-t border-line pt-3">
                      <ModalButton
                        label={
                          s.teacher_id ? "Change teacher" : "Assign teacher"
                        }
                        title={`${s.name} in ${c.label}`}
                        description="Who teaches this subject in this class."
                        className={smallBtn}
                      >
                        <SubjectTeacherForm
                          classId={c.id}
                          subjectId={s.id}
                          teachers={options.teachers}
                          teacherId={s.teacher_id}
                          onSaved={saved}
                        />
                      </ModalButton>
                      <button
                        type="button"
                        onClick={() =>
                          void remove(`/admin/classes/${c.id}/subjects/${s.id}`)
                        }
                        className={`ml-auto ${removeBtn}`}
                      >
                        Unlink
                      </button>
                    </div>
                  </li>
                );
              })}
            </ul>
          </div>
        ) : (
          <Panel>
            <EmptyState
              icon="📚"
              title="No subjects linked"
              hint={
                options.available_subjects.length
                  ? "Link the subjects this class studies."
                  : "All available subjects are linked."
              }
              action={link(heroPrimary)}
            />
          </Panel>
        ))}
    </div>
  );
}

function Overview({ ins, base }: { ins: ClassInsights; base: string }) {
  const ranked = ins.students
    .filter((s) => s.avg_quiz_percent != null)
    .sort((x, y) => (y.avg_quiz_percent ?? 0) - (x.avg_quiz_percent ?? 0));
  const low = ins.students.filter(
    (s) =>
      (s.attendance_30d_percent != null && s.attendance_30d_percent < 75) ||
      (s.avg_quiz_percent != null && s.avg_quiz_percent < 50),
  );
  const never = ins.students.filter((s) => !s.last_login_at).length;
  return (
    <div className="space-y-6">
      <div className="grid gap-6 [&>*]:min-w-0 xl:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
        <Panel
          title="Attendance, last 14 days"
          subtitle={
            ins.attendance_14d_percent != null
              ? `${ins.attendance_14d_percent}% present on marked days`
              : "No attendance marked in the last 14 days"
          }
        >
          <ol
            className="flex h-44 items-end gap-1.5"
            aria-label="Attendance percent by day"
          >
            {ins.attendance_14d.map((d) => (
              <li
                key={d.date}
                className="flex h-full flex-1 flex-col items-center justify-end gap-1"
                title={
                  d.marked
                    ? `${shortDay(d.date)}: ${d.percent}% of ${d.marked}`
                    : `${shortDay(d.date)}: not marked`
                }
              >
                <span className="text-[11px] tabular-nums text-ink-3">
                  {d.percent != null ? d.percent : ""}
                </span>
                <span
                  className="relative w-full max-w-9 flex-1 overflow-hidden rounded-md bg-line/50"
                  aria-hidden
                >
                  {d.percent != null && (
                    <span
                      className="absolute inset-x-0 bottom-0 rounded-md"
                      style={{
                        height: `${d.percent}%`,
                        background: d.percent >= 75 ? GREEN : "var(--warning)",
                      }}
                    />
                  )}
                </span>
                <span className="whitespace-nowrap text-[10px] text-ink-3">
                  {shortDay(d.date).split(" ")[0]}
                </span>
              </li>
            ))}
          </ol>
        </Panel>
        <Panel
          title="Subjects"
          subtitle="Class test average by subject"
          flush
          action={
            <Link
              href={`${base}?tab=subjects`}
              className="text-sm font-medium text-primary-dark hover:underline"
            >
              Manage
            </Link>
          }
        >
          {ins.subjects.length ? (
            <ul className="divide-y divide-line">
              {ins.subjects.map((s) => (
                <li key={s.id} className="space-y-1.5 px-5 py-3">
                  <p className="flex items-center justify-between gap-2 text-sm">
                    <span className="truncate font-medium text-ink">
                      {s.icon} {s.name}
                    </span>
                    <span
                      className={`shrink-0 text-xs ${s.teacher ? "text-ink-3" : "font-medium text-warning"}`}
                    >
                      {s.teacher?.name ?? "No teacher"}
                    </span>
                  </p>
                  <Meter
                    label={
                      s.quiz_attempts
                        ? plural(s.quiz_attempts, "attempt")
                        : "No attempts yet"
                    }
                    value={s.avg_quiz_percent ?? 0}
                    color={BLUE}
                  />
                </li>
              ))}
            </ul>
          ) : (
            <EmptyState icon="📚" title="No subjects linked" />
          )}
        </Panel>
      </div>

      <div className="grid gap-6 [&>*]:min-w-0 xl:grid-cols-3">
        <Panel
          title="Coursework"
          subtitle={`${plural(ins.assignments.published, "published assignment")}${ins.assignments.overdue ? ` · ${ins.assignments.overdue} past due` : ""}`}
          flush
          className="xl:col-span-2"
        >
          {ins.assignments.recent.length ? (
            <ul className="divide-y divide-line">
              {ins.assignments.recent.map((x) => {
                const total = ins.students.length;
                return (
                  <li
                    key={x.id}
                    className="flex flex-wrap items-center gap-x-4 gap-y-2 px-5 py-3"
                  >
                    <span
                      aria-hidden
                      className="grid size-9 shrink-0 place-items-center rounded-lg bg-page text-ink-2 ring-1 ring-line"
                    >
                      <UiIcon icon="📝" className="size-4" />
                    </span>
                    <div className="min-w-0 flex-1 basis-48">
                      <p className="truncate text-sm font-medium text-ink">
                        {x.title}
                      </p>
                      <p className="text-xs text-ink-3">
                        {[
                          x.subject,
                          `Due ${dueText(x.due_date)}`,
                          !x.is_published && "Draft",
                        ]
                          .filter(Boolean)
                          .join(" · ")}
                      </p>
                    </div>
                    <div className="w-40">
                      <Meter
                        label={`${x.submitted}/${total} handed in`}
                        value={total ? (x.submitted / total) * 100 : 0}
                        color={GREEN}
                      />
                    </div>
                    <StatusPill
                      tone={x.submitted - x.graded > 0 ? "warning" : "neutral"}
                    >
                      {x.submitted - x.graded > 0
                        ? `${x.submitted - x.graded} to grade`
                        : `${x.graded} graded`}
                    </StatusPill>
                  </li>
                );
              })}
            </ul>
          ) : (
            <EmptyState
              icon="📝"
              title="No assignments yet"
              hint="Teachers create assignments for this class from their panel."
            />
          )}
        </Panel>
        <Panel
          title="Needs attention"
          subtitle="Attendance under 75% or test average under 50%"
          flush
        >
          {low.length ? (
            <ul className="divide-y divide-line">
              {low.slice(0, 6).map((s) => (
                <li key={s.id} className="flex items-center gap-3 px-5 py-2.5">
                  <Avatar name={s.name} src={s.avatar} size={30} />
                  <Link
                    href={`/app/students/${s.public_id ?? s.id}`}
                    className="min-w-0 flex-1 truncate text-sm font-medium text-ink hover:underline"
                  >
                    {s.name}
                  </Link>
                  <span className="text-xs tabular-nums text-ink-3">
                    {pctText(s.attendance_30d_percent)} ·{" "}
                    {pctText(s.avg_quiz_percent)}
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="px-5 py-6 text-center text-sm text-ink-3">
              Nobody is below the line. 🎉
            </p>
          )}
          {never > 0 && (
            <p className="border-t border-line px-5 py-3 text-xs text-ink-2">
              <strong className="font-semibold text-ink">
                {plural(never, "student")}
              </strong>{" "}
              never signed in.
            </p>
          )}
        </Panel>
      </div>

      {ranked.length > 0 && (
        <Panel title="Top of the class" subtitle="Highest test averages" flush>
          <ol className="grid divide-y divide-line sm:grid-cols-2 sm:divide-y-0 lg:grid-cols-5">
            {ranked.slice(0, 5).map((s, i) => (
              <li key={s.id} className="flex items-center gap-3 px-5 py-3">
                <span
                  className={`grid size-7 shrink-0 place-items-center rounded-full text-xs font-semibold ${i === 0 ? "bg-primary-light text-brand" : "bg-page text-ink-2 ring-1 ring-line"}`}
                >
                  {i + 1}
                </span>
                <div className="min-w-0">
                  <Link
                    href={`/app/students/${s.public_id ?? s.id}`}
                    className="block truncate text-sm font-medium text-ink hover:underline"
                  >
                    {s.name}
                  </Link>
                  <p className="text-xs text-ink-3">
                    {s.avg_quiz_percent}% ·{" "}
                    {plural(s.quiz_attempts, "test", "tests")}
                  </p>
                </div>
              </li>
            ))}
          </ol>
        </Panel>
      )}
    </div>
  );
}

function StudentsTable({
  rows,
  onRemove,
}: {
  rows: ClassInsights["students"];
  onRemove: (studentId: number) => void;
}) {
  if (!rows.length)
    return (
      <p className="px-5 py-8 text-center text-sm text-ink-3">
        No student matches.
      </p>
    );
  return (
    <div className="overflow-x-auto">
      <table className="data-table min-w-3xl">
        <thead>
          <tr>
            <th className="w-20">Roll</th>
            <th>Student</th>
            <th>Attendance</th>
            <th>Test average</th>
            <th className="num">Lessons</th>
            <th className="num">Hand-ins</th>
            <th>Parents</th>
            <th>Last sign-in</th>
            <th>
              <span className="sr-only">Actions</span>
            </th>
          </tr>
        </thead>
        <tbody>
          {rows.map((s) => (
            <tr key={s.id}>
              <td className="tabular-nums text-ink-3">{s.roll_no ?? "—"}</td>
              <td>
                <span className="flex min-w-44 items-center gap-2.5">
                  <Avatar name={s.name} src={s.avatar} size={30} />
                  <Link
                    href={`/app/students/${s.public_id ?? s.id}`}
                    className="truncate font-medium text-ink hover:underline"
                  >
                    {s.name}
                  </Link>
                  {s.status !== "active" && (
                    <StatusPill tone="neutral">
                      {s.status.replace("_", " ")}
                    </StatusPill>
                  )}
                </span>
              </td>
              <td>
                <StatusPill
                  tone={
                    s.attendance_30d_percent == null
                      ? "neutral"
                      : s.attendance_30d_percent >= 75
                        ? "success"
                        : "warning"
                  }
                >
                  {pctText(s.attendance_30d_percent)}
                </StatusPill>
              </td>
              <td>
                <StatusPill tone={tone(s.avg_quiz_percent)}>
                  {pctText(s.avg_quiz_percent)}
                </StatusPill>
              </td>
              <td className="num">{s.lessons_completed}</td>
              <td className="num">{s.assignments_handed_in}</td>
              <td className="whitespace-nowrap text-xs">
                {s.parents_count ? (
                  plural(s.parents_count, "parent")
                ) : (
                  <span className="text-ink-3">None</span>
                )}
              </td>
              <td className="whitespace-nowrap text-xs">
                {since(s.last_login_at) ?? (
                  <span className="text-warning">Never</span>
                )}
              </td>
              <td className="text-right">
                <button
                  type="button"
                  onClick={() => onRemove(s.id)}
                  className={removeBtn}
                >
                  Remove
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
