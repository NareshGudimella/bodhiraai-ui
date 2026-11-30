"use client";

import { Avatar } from "@/components/avatar";
import { EmptyState, PageHero, Panel } from "@/components/kit";
import type { MyClass } from "@/lib/student-api";
import { usePageData } from "@/components/browser-page";

/** not in legacy (2026-11-29): the student's class, class teacher and who teaches each subject. 2026-11-30: loaded in the browser. */
export function MyClassClient() {
  const { data: classes, gate } = usePageData<MyClass[]>(
    "/student/class",
    {},
    "your class",
  );
  if (gate || !classes) return gate;
  const [main] = classes;
  const teachers = new Set(
    classes.flatMap((c) => c.subjects.map((s) => s.teacher).filter(Boolean)),
  );
  return (
    <div className="space-y-6">
      <PageHero
        eyebrow="School"
        title={main ? main.label : "My class"}
        subtitle={
          main
            ? "Your class teacher, your subjects and who teaches them."
            : "Your school hasn't added you to a class yet."
        }
        icon="🏫"
        chips={
          main?.academic_year
            ? [{ label: main.academic_year, tone: "brand" }]
            : undefined
        }
        stats={
          main
            ? [
                { label: "Roll number", value: main.roll_no ?? "–" },
                {
                  label: "Classmates",
                  value: Math.max(0, main.students - 1),
                  hint: `${main.students} in the class`,
                },
                { label: "Subjects", value: main.subjects.length },
                {
                  label: "Teachers",
                  value: teachers.size,
                  hint: "teach your subjects",
                },
              ]
            : undefined
        }
      />
      {classes.length ? (
        classes.map((c) => (
          <div
            key={c.id}
            className="grid gap-6 [&>*]:min-w-0 lg:grid-cols-[320px_minmax(0,1fr)]"
          >
            <Panel
              title="Class teacher"
              subtitle={classes.length > 1 ? c.label : undefined}
            >
              {c.class_teacher ? (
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
                    <p className="mt-1 text-xs text-ink-3">
                      Looks after your class: attendance and your parents&apos;
                      first contact.
                    </p>
                  </div>
                </div>
              ) : (
                <p className="text-sm text-ink-3">Not assigned yet.</p>
              )}
            </Panel>
            <Panel
              title="Subjects & teachers"
              subtitle={`${c.subjects.length} subjects in ${c.label}`}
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
            hint="Your school adds you to a class. You can still learn from your subjects."
          />
        </Panel>
      )}
    </div>
  );
}
