"use client";

import Form from "next/form";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { SearchField } from "@/components/list-tools";
import { ModalButton } from "@/components/kit-dialog";
import {
  EmptyState,
  PageHero,
  Panel,
  Segmented,
  StatusPill,
  heroPrimary,
  heroSecondary,
} from "@/components/kit";
import {
  LoadFailed,
  PageSkeleton,
  usePaywallOn402,
} from "@/components/browser-page";
import { useShell } from "@/components/client-shell";
import { DeleteButton } from "@/components/delete-button";
import { deleteClasses } from "@/lib/admin-actions";
import type { adminApi } from "@/lib/admin-api";
import { branchGradeList, gradeOrder, type ClassGrades } from "@/lib/grades";
import { useBrowserData } from "@/lib/use-browser-data";
import { plural } from "../admin-kit";
import { CreateClassForm } from "./create-class-form";

type ClassRow = Awaited<ReturnType<typeof adminApi.classes>>[number];

const smallBtn =
  "rounded-lg px-2.5 py-1 text-sm font-medium ring-1 ring-inset ring-line transition hover:bg-page";

/**
 * 2026-11-30: loaded in the browser from the API (not in legacy).
 * not in legacy (2026-12-22): simpler. A class is a grade; under it are its sections, each
 * with a section teacher and its students. Grades come from the institution's syllabus (and
 * a branch's own grades); every grade and section can be deleted.
 */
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
  const { data: gradeData, loading: gradesLoading } =
    useBrowserData<ClassGrades>("/admin/class-grades");
  usePaywallOn402(error);
  if (loading || teachersLoading || gradesLoading || !me)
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
  const manager = me.role === "branch_manager";
  const grades: ClassGrades = {
    grades: gradeData?.grades ?? [],
    branches: manager ? [] : (gradeData?.branches ?? []),
  };
  const teachers = (teacherRows ?? []).map((t) => ({ id: t.id, name: t.name }));
  const year = new Date().getFullYear();
  const defaultYear = `${year}-${String(year + 1).slice(-2)}`;

  // Filters in the URL, on the loaded list.
  const branch = searchParams.get("branch") ?? "";
  const q = (searchParams.get("q") ?? "").trim().toLowerCase();
  const inBranch = (c: ClassRow, v = branch) =>
    !v || (v === "none" ? !c.branch_id : String(c.branch_id) === v);
  const shown = classes.filter(
    (c) =>
      inBranch(c) &&
      (!q ||
        `grade ${c.grade} ${c.section} ${c.label} ${c.class_teacher ?? ""}`
          .toLowerCase()
          .includes(q)),
  );
  const href = (next: Record<string, string>) => {
    const p = new URLSearchParams({
      ...(branch && { branch }),
      ...(q && { q }),
      ...next,
    });
    for (const [k, v] of [...p]) if (!v) p.delete(k);
    return `/app/classes${p.size ? `?${p}` : ""}`;
  };

  const byGrade = new Map<string, ClassRow[]>();
  for (const c of shown)
    byGrade.set(c.grade, [...(byGrade.get(c.grade) ?? []), c]);
  const used = [...byGrade.keys()].sort(gradeOrder);
  // The grades that can still be started: the syllabus's, within the chosen branch's.
  const myBranch = manager
    ? gradeData?.branches.find((b) => b.id === me.branch_id)
    : gradeData?.branches.find((b) => String(b.id) === branch);
  const open = branchGradeList(
    grades.grades.map((g) => g.grade),
    myBranch,
  ).filter(
    (g) =>
      !classes.some(
        (c) => c.grade.toLowerCase() === g.toLowerCase() && inBranch(c),
      ),
  );
  const syllabusOf = (g: string) =>
    grades.grades.find((x) => x.grade.toLowerCase() === g.toLowerCase())
      ?.syllabus;

  const students = shown.reduce((n, c) => n + c.students_count, 0);
  const noTeacher = shown.filter((c) => !c.class_teacher).length;

  const add = (cls: string, forGrade?: string, label?: string) => (
    <ModalButton
      label={label ?? (forGrade ? "+ Add section" : "+ Add class")}
      title={forGrade ? `New section in Grade ${forGrade}` : "Add a class"}
      description={
        forGrade
          ? "Name the section and choose its teacher. Next you'll upload its students."
          : "Choose the grade, then name its first section and choose its teacher."
      }
      className={cls}
    >
      <CreateClassForm
        teachers={teachers}
        defaultYear={defaultYear}
        grades={grades}
        branchId={manager ? (me.branch_id ?? null) : null}
        defaultGrade={forGrade}
      />
    </ModalButton>
  );

  return (
    <div className="space-y-6">
      <PageHero
        eyebrow="Academics"
        title="Classes"
        subtitle="Each class is a grade. Inside it are its sections, each with a section teacher and its students."
        actions={
          <>
            <Link href="/app/analytics" className={heroSecondary}>
              Class analytics
            </Link>
            {add(heroPrimary)}
          </>
        }
        stats={[
          {
            label: "Classes",
            value: used.length,
            hint: "grades with sections",
          },
          { label: "Sections", value: shown.length },
          { label: "Students", value: students.toLocaleString("en-IN") },
          {
            label: "Need a teacher",
            value: noTeacher,
            hint: noTeacher
              ? "sections without a teacher"
              : "every section has one",
          },
        ]}
      />

      <ol className="grid gap-3 sm:grid-cols-3">
        {[
          [
            "1",
            "Add a class",
            "Pick a grade from your syllabus. Its subjects are added for you.",
          ],
          ["2", "Add sections", "A, B, C… each with its own section teacher."],
          [
            "3",
            "Upload students",
            "Open a section and upload its students from a spreadsheet.",
          ],
        ].map(([n, t, d]) => (
          <li
            key={n}
            className="flex gap-3 rounded-2xl bg-card p-4 ring-1 ring-line"
          >
            <span className="grid size-8 shrink-0 place-items-center rounded-full bg-primary-dark text-sm font-semibold text-white">
              {n}
            </span>
            <span>
              <span className="block text-sm font-semibold text-ink">{t}</span>
              <span className="block text-xs text-ink-3">{d}</span>
            </span>
          </li>
        ))}
      </ol>

      {classes.length > 0 && (
        <div className="flex flex-wrap items-center gap-2">
          <Form action="/app/classes" role="search" className="min-w-56 flex-1">
            {branch && <input type="hidden" name="branch" value={branch} />}
            <SearchField
              value={q}
              placeholder="Find a grade, section or teacher"
              label="Find a class"
              clearHref={href({ q: "" })}
            />
          </Form>
          {grades.branches.length > 0 && (
            <Segmented
              label="Branch"
              items={[
                ["", "All branches"],
                ...grades.branches.map((b) => [String(b.id), b.name]),
                ["none", "Whole institution"],
              ].map(([v, label]) => ({
                key: v || "all",
                href: href({ branch: v }),
                on: branch === v,
                label,
                count: classes.filter((c) => inBranch(c, v)).length,
              }))}
            />
          )}
        </div>
      )}

      {used.length ? (
        <div className="grid gap-5 lg:grid-cols-2">
          {used.map((g) => (
            <GradeCard
              key={g}
              grade={g}
              syllabus={syllabusOf(g)}
              sections={byGrade.get(g)!}
              addSection={add(smallBtn, g)}
              onChanged={() => void reload()}
              canForce={me.role === "admin"}
            />
          ))}
        </div>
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
              hint="Add your first class: choose a grade, name its section and choose the teacher."
              action={add(heroPrimary)}
            />
          )}
        </Panel>
      )}

      {open.length > 0 && !q && (
        <Panel
          title="Grades not started yet"
          subtitle={
            myBranch?.grades?.length
              ? `The grades ${myBranch.name} teaches that have no sections yet.`
              : grades.grades.some((x) => x.from_syllabus)
                ? "In your syllabus, with no sections yet."
                : "No sections yet."
          }
        >
          <div className="flex flex-wrap gap-2">
            {open.map((g) => (
              <span key={g}>{add(smallBtn, g, `+ Grade ${g}`)}</span>
            ))}
          </div>
        </Panel>
      )}
    </div>
  );
}

/** One grade (a class) and its sections; each section and the whole grade can be deleted. */
function GradeCard({
  canForce,
  grade,
  syllabus,
  sections,
  addSection,
  onChanged,
}: {
  canForce: boolean;
  grade: string;
  syllabus?: string;
  sections: ClassRow[];
  addSection: React.ReactNode;
  onChanged: () => void;
}) {
  const list = [...sections].sort((x, y) => x.section.localeCompare(y.section));
  const students = list.reduce((n, c) => n + c.students_count, 0);
  return (
    <section className="flex flex-col rounded-2xl bg-card shadow-card ring-1 ring-line">
      <header className="flex flex-wrap items-start gap-3 border-b border-line px-5 py-4">
        <span
          aria-hidden
          className="grid size-11 shrink-0 place-items-center rounded-xl bg-primary-light text-base font-semibold text-brand ring-1 ring-line"
        >
          {grade}
        </span>
        <div className="min-w-0 flex-1">
          <h2 className="text-base font-semibold text-ink">Grade {grade}</h2>
          <p className="text-xs text-ink-3">
            {[
              syllabus,
              plural(list.length, "section"),
              plural(students, "student"),
            ]
              .filter(Boolean)
              .join(" · ")}
          </p>
        </div>
        <div className="flex items-start gap-2">
          {addSection}
          <DeleteButton
            action={() => deleteClasses(list.map((c) => c.id))}
            force={
              canForce
                ? {
                    action: () =>
                      deleteClasses(
                        list.map((c) => c.id),
                        true,
                      ),
                    warning: `Delete Grade ${grade} with all its sections' attendance, homework and notes?`,
                  }
                : undefined
            }
            confirmText={`Delete Grade ${grade} and all its ${plural(list.length, "section")}? The students stay in your institution; they only leave these sections.`}
            onDone={onChanged}
          >
            Delete class
          </DeleteButton>
        </div>
      </header>
      <ul className="divide-y divide-line">
        {list.map((c) => (
          <SectionRow
            key={c.id}
            c={c}
            onChanged={onChanged}
            canForce={canForce}
          />
        ))}
      </ul>
    </section>
  );
}

function SectionRow({
  c,
  onChanged,
  canForce,
}: {
  c: ClassRow;
  onChanged: () => void;
  canForce: boolean;
}) {
  const href = `/app/classes/${c.slug ?? c.id}`;
  const missing = [
    !c.class_teacher && "no teacher",
    !c.students_count && "no students",
    !c.subjects_count && "no subjects",
  ].filter(Boolean) as string[];
  return (
    <li className="flex flex-wrap items-center gap-3 px-5 py-3">
      <Link
        href={href}
        className="flex min-w-0 flex-1 items-center gap-3 hover:underline"
      >
        <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-page text-sm font-semibold text-ink ring-1 ring-line">
          {c.section.toUpperCase()}
        </span>
        <span className="min-w-0">
          <span className="block text-sm font-medium text-ink">
            Section {c.section.toUpperCase()}
            {c.branch?.name && (
              <span className="font-normal text-ink-3"> · {c.branch.name}</span>
            )}
          </span>
          <span className="block truncate text-xs text-ink-3">
            {c.class_teacher
              ? `Teacher: ${c.class_teacher}`
              : "No section teacher yet"}{" "}
            · {plural(c.students_count, "student")} ·{" "}
            {plural(c.subjects_count, "subject")}
          </span>
        </span>
      </Link>
      {missing.length ? (
        <StatusPill tone="warning">Needs {missing.join(", ")}</StatusPill>
      ) : (
        <StatusPill tone="success">Ready</StatusPill>
      )}
      <Link
        href={href}
        className="text-sm font-medium text-primary-dark hover:underline"
      >
        Open →
      </Link>
      <DeleteButton
        action={() => deleteClasses([c.id])}
        force={
          canForce
            ? {
                action: () => deleteClasses([c.id], true),
                warning: `Delete Grade ${c.grade} – ${c.section.toUpperCase()} with all its attendance, homework and notes?`,
              }
            : undefined
        }
        confirmText={`Delete Grade ${c.grade} – ${c.section.toUpperCase()}? Its ${plural(c.students_count, "student")} stay in your institution; they only leave this section.`}
        onDone={onChanged}
      />
    </li>
  );
}
