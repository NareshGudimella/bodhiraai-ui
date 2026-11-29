import type { Metadata } from "next";
import { ProgressRing } from "@/components/charts/ProgressRing";
import { EmptyState, PageHero, Segmented } from "@/components/kit";
import { studentApi, type Subject } from "@/lib/student-api";
import { plural } from "../parts";
import { SubjectGrid } from "./subject-grid";

export const metadata: Metadata = { title: "Subjects" };

/** not in legacy: a progress filter in the URL (?progress=), computed from the subjects already loaded. */
const FILTERS = [["", "All"], ["active", "In progress"], ["new", "Not started"], ["done", "Completed"]] as const;
const stage = (s: Subject) => {
  const c = s.completion;
  if (!c || !c.lessons_completed) return "new";
  return c.lessons_completed >= c.lessons_total ? "done" : "active";
};

export default async function SubjectsPage({ searchParams }: PageProps<"/student/subjects">) {
  const [subjects, sp] = await Promise.all([studentApi.subjects(), searchParams]);
  const filter = FILTERS.some(([k]) => k && k === sp.progress) ? String(sp.progress) : "";
  const shown = subjects.filter((s) => !filter || stage(s) === filter);
  const lessons = subjects.reduce((n, s) => n + (s.completion?.lessons_total ?? 0), 0);
  const done = subjects.reduce((n, s) => n + (s.completion?.lessons_completed ?? 0), 0);
  const chapters = subjects.reduce((n, s) => n + (s.chapters_count ?? 0), 0);

  return (
    <div className="space-y-6">
      <PageHero
        eyebrow="Learn"
        title="Subjects"
        subtitle="Pick a subject to see its chapters."
        stats={[
          { label: "Subjects", value: subjects.length },
          { label: "Chapters", value: chapters },
          { label: "Lessons done", value: `${done}/${lessons}`, hint: lessons ? `${lessons - done} to go` : undefined },
        ]}
        aside={<ProgressRing value={lessons ? Math.round((done / lessons) * 100) : null} label="Overall progress" size={76} />}
      />

      {subjects.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Segmented
            label="Subject progress"
            items={FILTERS.map(([k, label]) => ({
              key: k || "all",
              href: k ? `/subjects?progress=${k}` : "/subjects",
              on: filter === k,
              label,
              count: k ? subjects.filter((s) => stage(s) === k).length : subjects.length,
            }))}
          />
          <p className="text-xs text-ink-3">{plural(shown.length, "subject")} shown</p>
        </div>
      )}

      {subjects.length && !shown.length ? (
        <div className="rounded-2xl bg-card shadow-card ring-1 ring-line">
          <EmptyState icon="🔎" title={`No ${FILTERS.find(([k]) => k === filter)?.[1].toLowerCase()} subjects`} hint="Try another tab." />
        </div>
      ) : (
        <SubjectGrid subjects={shown} />
      )}
    </div>
  );
}
