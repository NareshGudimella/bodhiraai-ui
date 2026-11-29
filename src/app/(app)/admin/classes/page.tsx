import type { Metadata } from "next";
import Link from "next/link";
import { ModalButton } from "@/components/kit-dialog";
import { EmptyState, PageHero, Panel, Segmented, heroPrimary, heroSecondary, rowClass, rowLinkClass } from "@/components/kit";
import { adminApi } from "@/lib/admin-api";
import { getCurrentUser } from "@/lib/dal";
import { RowArrow, plural } from "../admin-kit";
import { CreateClassForm } from "./create-class-form";

export const metadata: Metadata = { title: "Classes" };

const TEACHER = [["", "All"], ["assigned", "With class teacher"], ["none", "No class teacher"]] as const;

export default async function AdminClassesPage({ searchParams }: PageProps<"/admin/classes">) {
  const sp = await searchParams;
  const me = await getCurrentUser();
  const [classes, teachers, branches] = await Promise.all([adminApi.classes(), adminApi.users(new URLSearchParams({ role: "teacher", per_page: "100" })), adminApi.branchOptions(me.role)]);
  // Legacy class-form default: date('Y').'-'.substr(date('Y')+1, -2)
  const year = new Date().getFullYear();
  const defaultYear = `${year}-${String(year + 1).slice(-2)}`;

  // not in legacy: list filters in the URL (on the loaded list; the API has no class filters).
  const teacher = sp.teacher === "assigned" || sp.teacher === "none" ? sp.teacher : "";
  const branch = typeof sp.branch === "string" ? sp.branch : "";
  const byTeacher = (c: (typeof classes)[number], t: string) => !t || (t === "none") === !c.class_teacher;
  const byBranch = (c: (typeof classes)[number]) => !branch || (branch === "none" ? !c.branch_id : String(c.branch_id) === branch);
  const shown = classes.filter((c) => byTeacher(c, teacher) && byBranch(c));
  const href = (next: Record<string, string>) => {
    const p = new URLSearchParams({ ...(teacher && { teacher }), ...(branch && { branch }), ...next });
    for (const [k, v] of [...p]) if (!v) p.delete(k);
    return `/classes${p.size ? `?${p}` : ""}`;
  };

  const students = classes.reduce((n, c) => n + c.students_count, 0);
  const subjects = classes.reduce((n, c) => n + c.subjects_count, 0);
  const noTeacher = classes.filter((c) => !c.class_teacher).length;
  const years = [...new Set(classes.map((c) => c.academic_year).filter((y): y is string => !!y))].sort();
  const empty = classes.filter((c) => !c.students_count).length;

  const newClass = (cls: string) => (
    <ModalButton label="+ New class" title="New class" description="Create the class, then add students and subjects to it." className={cls}>
      <CreateClassForm teachers={teachers.users.map((t) => ({ id: t.id, name: t.name }))} defaultYear={defaultYear} branches={branches} />
    </ModalButton>
  );

  return (
    <div className="space-y-6">
      <PageHero
        eyebrow="Academics"
        title="Classes"
        subtitle="Every class and section, with its class teacher, students and subjects."
        actions={<><Link href="/analytics" className={heroSecondary}>Class analytics</Link>{newClass(heroPrimary)}</>}
        stats={[
          { label: "Classes", value: classes.length, hint: years.length ? years.join(", ") : classes.length ? "no academic year set" : "create the first one" },
          { label: "Students enrolled", value: students, hint: classes.length ? `≈ ${Math.round(students / classes.length)} per class` : undefined },
          { label: "Subjects linked", value: subjects, hint: classes.length ? `≈ ${(subjects / classes.length).toFixed(1)} per class` : undefined },
          { label: "Need attention", value: noTeacher + empty, hint: noTeacher + empty ? `${plural(noTeacher, "class", "classes")} without a teacher · ${empty} empty` : "every class is staffed" },
        ]}
      />

      {classes.length > 0 && (
        <div className="flex flex-wrap items-center gap-2">
          <Segmented label="Class teacher" items={TEACHER.map(([v, label]) => ({
            key: v || "all", href: href({ teacher: v }), on: teacher === v, label,
            count: classes.filter((c) => byTeacher(c, v) && byBranch(c)).length,
          }))} />
          {branches.length > 0 && (
            <Segmented label="Branch" items={[["", "All branches"], ...branches.map((b) => [String(b.id), b.name]), ["none", "Whole institution"]].map(([v, label]) => ({
              key: v || "all", href: href({ branch: v }), on: branch === v, label,
              count: classes.filter((c) => byTeacher(c, teacher) && (!v || (v === "none" ? !c.branch_id : String(c.branch_id) === v))).length,
            }))} />
          )}
        </div>
      )}

      <Panel title="All classes" subtitle={shown.length !== classes.length ? `${shown.length} of ${plural(classes.length, "class", "classes")}` : plural(classes.length, "class", "classes")} flush>
        {shown.length ? (
          <ul className="divide-y divide-line">
            {shown.map((c) => (
              <li key={c.id} className={rowClass}>
                <span aria-hidden className="grid size-11 shrink-0 place-items-center rounded-xl bg-primary-light text-sm font-semibold text-brand ring-1 ring-line">
                  {c.label.replace(/^(grade|class)\s*/i, "").split(/\s*-\s*/).join("")}
                </span>
                <div className="min-w-0 flex-1">
                  <Link href={`/classes/${c.slug ?? c.id}`} className={rowLinkClass}>{c.label}</Link>
                  <p className="mt-0.5 text-[13px] text-ink-2">
                    {c.class_teacher ? <>Class teacher: <span className="text-ink">{c.class_teacher}</span></> : <span className="font-medium text-warning">No class teacher</span>}
                  </p>
                  <p className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-ink-3">
                    <span className={c.students_count ? "" : "font-medium text-warning"}>{c.students_count ? plural(c.students_count, "student") : "No students yet"}</span>
                    <span className={c.subjects_count ? "" : "font-medium text-warning"}>{c.subjects_count ? plural(c.subjects_count, "subject") : "No subjects yet"}</span>
                    {c.academic_year && <span>{c.academic_year}</span>}
                    {c.branch && <span className="rounded-full bg-card px-2 py-0.5 ring-1 ring-inset ring-line">{c.branch.name}</span>}
                  </p>
                </div>
                <RowArrow />
              </li>
            ))}
          </ul>
        ) : classes.length ? (
          <EmptyState icon="🔎" title="No classes match these filters" action={<Link href="/classes" className={heroSecondary}>Show all classes</Link>} />
        ) : (
          <EmptyState icon="🏫" title="No classes yet" hint="Create a class, then enrol students and link subjects." action={newClass(heroPrimary)} />
        )}
      </Panel>
    </div>
  );
}
