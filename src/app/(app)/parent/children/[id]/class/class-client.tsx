"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { Avatar } from "@/components/avatar";
import { EmptyState, Panel, heroPrimary } from "@/components/kit";
import type { parentApi } from "@/lib/parent-api";
import type { MyClass } from "@/lib/student-api";
import { usePageData, useCanonical } from "@/components/browser-page";
import ParentLoading from "@/app/(app)/parent/loading";
import { ChildHeader, plural } from "../child-header";

type Child = Awaited<ReturnType<typeof parentApi.child>>;

/** not in legacy (2026-11-29): the child's class, its class teacher and who teaches each subject. */
export function ChildClassClient() {
  const { id } = useParams<{ id: string }>();
  const path = `/parent/children/${encodeURIComponent(id)}`;
  const c1 = usePageData<Child>(
    path,
    undefined,
    "this page",
    <ParentLoading />,
  );
  const c2 = usePageData<MyClass[]>(
    `${path}/class`,
    undefined,
    "this page",
    <ParentLoading />,
  );
  const child = c1.data;
  const classes = c2.data;
  useCanonical(id, child?.student.public_id, "/app/children", "/class");
  if (!child || !classes) return c1.gate ?? c2.gate;
  const teachers = new Set(
    classes
      .flatMap((c) => [
        c.class_teacher?.name,
        ...c.subjects.map((s) => s.teacher),
      ])
      .filter(Boolean),
  );
  return (
    <div className="space-y-6">
      <ChildHeader
        id={id}
        current="/class"
        student={child.student}
        school={child.student.school?.name}
        stats={
          classes[0]
            ? [
                {
                  label: "Class",
                  value: classes[0].label.replace(/^Grade /, ""),
                  hint: classes[0].academic_year ?? undefined,
                },
                { label: "Roll number", value: classes[0].roll_no ?? "–" },
                {
                  label: "Classmates",
                  value: Math.max(0, classes[0].students - 1),
                },
                { label: "Teachers", value: teachers.size },
              ]
            : undefined
        }
      />
      {classes.length ? (
        classes.map((c) => (
          <div
            key={c.id}
            className="grid gap-6 [&>*]:min-w-0 lg:grid-cols-[340px_minmax(0,1fr)]"
          >
            <Panel
              title="Class teacher"
              subtitle={`${c.label}${c.academic_year ? ` · ${c.academic_year}` : ""}`}
            >
              {c.class_teacher ? (
                <div className="space-y-4">
                  <div className="flex items-center gap-3">
                    <Avatar name={c.class_teacher.name} size={48} />
                    <div className="min-w-0">
                      <p className="font-semibold text-ink">
                        {c.class_teacher.name}
                      </p>
                      {c.class_teacher.email && (
                        <a
                          href={`mailto:${c.class_teacher.email}`}
                          className="block truncate text-sm text-primary-dark hover:underline"
                        >
                          {c.class_teacher.email}
                        </a>
                      )}
                    </div>
                  </div>
                  <p className="text-xs text-ink-3">
                    Your first contact for attendance, behaviour and anything
                    about the class.
                  </p>
                  <Link href="/app/messages" className={heroPrimary}>
                    💬 Message the teacher
                  </Link>
                </div>
              ) : (
                <p className="text-sm text-ink-3">
                  The school hasn&apos;t assigned a class teacher yet.
                </p>
              )}
            </Panel>
            <Panel
              title="Subjects & teachers"
              subtitle={plural(c.subjects.length, "subject")}
              flush
            >
              {c.subjects.length ? (
                <ul className="grid divide-y divide-line sm:grid-cols-2 sm:divide-y-0">
                  {c.subjects.map((s) => (
                    <li
                      key={s.name}
                      className="flex items-center gap-3 border-line px-5 py-3 sm:border-b"
                    >
                      <span
                        aria-hidden
                        className="grid size-10 shrink-0 place-items-center rounded-xl bg-primary-light text-lg ring-1 ring-line"
                      >
                        {s.icon ?? "📘"}
                      </span>
                      <div className="min-w-0">
                        <p className="truncate font-medium text-ink">
                          {s.name}
                        </p>
                        <p className="truncate text-xs text-ink-3">
                          {s.teacher ?? "Teacher to be assigned"}
                        </p>
                      </div>
                    </li>
                  ))}
                </ul>
              ) : (
                <EmptyState icon="📚" title="No subjects yet" />
              )}
            </Panel>
          </div>
        ))
      ) : (
        <Panel>
          <EmptyState
            icon="🏫"
            title="Not in a class yet"
            hint="The school adds your child to a class."
          />
        </Panel>
      )}
    </div>
  );
}
