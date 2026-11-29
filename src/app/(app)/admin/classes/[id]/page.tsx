import { Avatar } from "@/components/avatar";
import { ModalButton } from "@/components/kit-dialog";
import { EmptyState, PageHero, Panel, StatusPill, Trail, heroPrimary, heroSecondary } from "@/components/kit";
import { unenrolStudent, unlinkSubject } from "@/lib/admin-actions";
import { adminApi } from "@/lib/admin-api";
import { canonical } from "@/lib/canonical";
import { CHART_COLORS } from "@/components/charts/scale";
import { ProgressRing } from "@/components/charts/ProgressRing";
import { plural } from "../../admin-kit";
import { EnrolForm, LinkSubjectForm } from "./class-forms";

const removeBtn = "rounded-lg px-2.5 py-1 text-xs font-medium text-ink-2 ring-1 ring-line transition hover:bg-danger-light hover:text-danger";

export default async function AdminClassPage({ params }: PageProps<"/admin/classes/[id]">) {
  const { id } = await params;
  const [detail, options] = await Promise.all([adminApi.class(id), adminApi.classOptions(id)]);
  const { class: c, students, subjects } = detail;
  canonical(id, c.slug, "/classes");
  const teacherName = new Map(options.teachers.map((t) => [t.id, t.name]));
  const taught = subjects.filter((s) => s.teacher_id).length;
  const coverage = subjects.length ? Math.round((taught / subjects.length) * 100) : null;

  const enrol = (cls: string, label = "+ Add student") =>
    options.available_students.length > 0 && (
      <ModalButton label={label} title="Add a student" description={`Enrol a student in ${c.label}.`} className={cls}>
        <EnrolForm classId={c.id} students={options.available_students} />
      </ModalButton>
    );
  const link = (cls: string, label = "+ Link subject") =>
    options.available_subjects.length > 0 && (
      <ModalButton label={label} title="Link a subject" description={`Add a subject to ${c.label} and choose its teacher.`} className={cls}>
        <LinkSubjectForm classId={c.id} subjects={options.available_subjects} teachers={options.teachers} />
      </ModalButton>
    );

  return (
    <div className="space-y-6">
      <Trail items={[{ href: "/classes", label: "Classes" }, { label: c.label }]} />
      <PageHero
        eyebrow="Class"
        title={c.label}
        icon="🏫"
        chips={[
          ...(c.academic_year ? [{ label: c.academic_year, tone: "brand" as const }] : []),
          c.class_teacher ? { label: "Class teacher assigned", tone: "success" as const } : { label: "No class teacher", tone: "warning" as const },
        ]}
        details={[
          ["Class teacher", c.class_teacher ?? <span className="text-ink-3">Unassigned</span>],
          ["Academic year", c.academic_year ?? <span className="text-ink-3">Not set</span>],
        ]}
        actions={<>{link(heroSecondary)}{enrol(heroPrimary)}</>}
        stats={[
          { label: "Students", value: students.length, hint: options.available_students.length ? `${options.available_students.length} more can be added` : "everyone is enrolled" },
          { label: "Subjects", value: subjects.length, hint: options.available_subjects.length ? `${options.available_subjects.length} more available` : "all subjects linked" },
          { label: "Subject teachers", value: taught, hint: subjects.length - taught ? `${plural(subjects.length - taught, "subject")} without a teacher` : subjects.length ? "every subject is taught" : "link a subject first" },
        ]}
        aside={<ProgressRing value={coverage} label="Subjects with a teacher" size={76} color={CHART_COLORS[2]} />}
      />

      <div className="grid gap-6 [&>*]:min-w-0 xl:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
        <Panel
          title="Students"
          subtitle={students.length ? `${plural(students.length, "student")} enrolled` : undefined}
          flush
          action={enrol(`${heroSecondary} py-1.5`, "+ Add") || (students.length > 0 && <span className="text-xs text-ink-3">Every student is in this class.</span>)}
        >
          {students.length ? (
            <div className="overflow-x-auto">
              <table className="data-table">
                <thead><tr><th className="w-20">Roll</th><th>Student</th><th>Grade</th><th /></tr></thead>
                <tbody>
                  {students.map((s) => (
                    <tr key={s.id}>
                      <td className="tabular-nums text-ink-3">{s.roll_no ?? "—"}</td>
                      <td><span className="flex items-center gap-2.5 font-medium text-ink"><Avatar name={s.name} src={s.avatar} size={30} />{s.name}</span></td>
                      <td className="text-ink-2">{s.grade ? `Grade ${s.grade}` : "—"}</td>
                      <td className="text-right">
                        <form action={unenrolStudent.bind(null, c.id, s.id)}>
                          <button className={removeBtn}>Remove</button>
                        </form>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <EmptyState icon="🧑‍🎓" title="No students enrolled" hint={options.available_students.length ? "Add students to this class." : "Every student in the school is already in this class."} action={enrol(heroPrimary)} />
          )}
        </Panel>

        <Panel
          title="Subjects"
          className="h-fit xl:sticky xl:top-20"
          subtitle={subjects.length ? `${plural(subjects.length, "subject")} · ${taught} with a teacher` : undefined}
          flush
          action={link(`${heroSecondary} py-1.5`, "+ Link") || (subjects.length > 0 && <span className="text-xs text-ink-3">All available subjects are linked.</span>)}
        >
          {subjects.length ? (
            <ul className="divide-y divide-line">
              {subjects.map((s) => (
                <li key={s.id} className="flex items-center gap-3 px-5 py-3">
                  <span aria-hidden className="grid size-10 shrink-0 place-items-center rounded-xl bg-primary-light text-lg ring-1 ring-line">{s.icon ?? "📘"}</span>
                  <span className="min-w-0 flex-1">
                    <span className="flex flex-wrap items-center gap-2 font-medium text-ink">
                      {s.name}
                      {s.grade && <span className="rounded-full bg-card px-2 py-0.5 text-[11px] font-medium text-ink-2 ring-1 ring-inset ring-line">Grade {s.grade}</span>}
                    </span>
                    <span className="mt-0.5 block text-xs">
                      {s.teacher_id ? <span className="text-ink-2">Teacher: {teacherName.get(s.teacher_id) ?? `#${s.teacher_id}`}</span> : <StatusPill tone="warning">No teacher</StatusPill>}
                    </span>
                  </span>
                  <form action={unlinkSubject.bind(null, c.id, s.id)}>
                    <button className={removeBtn}>Unlink</button>
                  </form>
                </li>
              ))}
            </ul>
          ) : (
            <EmptyState icon="📚" title="No subjects linked" hint={options.available_subjects.length ? "Link the subjects this class studies." : "All available subjects are linked."} action={link(heroPrimary)} />
          )}
        </Panel>
      </div>
    </div>
  );
}
