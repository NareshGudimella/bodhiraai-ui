import Link from "next/link";
import { ProgressRing } from "@/components/charts/ProgressRing";
import { EmptyState, PageHero, Panel, Trail, rowClass, rowLinkClass, tintTile } from "@/components/kit";
import { canonical } from "@/lib/canonical";
import { studentApi } from "@/lib/student-api";
import { RowArrow, plural } from "../../parts";

export default async function SubjectPage({ params }: PageProps<"/student/subjects/[id]">) {
  const { id } = await params;
  const { subject, chapters } = await studentApi.subject(id);
  canonical(id, subject.url_slug, "/app/subjects");
  const accent = subject.color || "var(--primary-dark)";
  const lessons = chapters.reduce((n, c) => n + (c.lessons_count ?? 0), 0);
  const c = subject.completion;

  return (
    <div className="space-y-6">
      <Trail items={[{ href: "/app/subjects", label: "Subjects" }, { label: subject.name }]} />
      <PageHero
        icon={subject.icon ?? "📘"}
        accent={accent}
        eyebrow={subject.grade ? `Grade ${subject.grade}` : "Subject"}
        title={subject.name}
        subtitle={subject.description ?? undefined}
        stats={[
          { label: "Chapters", value: chapters.length },
          { label: "Lessons", value: c?.lessons_total ?? lessons },
          ...(c ? [{ label: "Completed", value: `${c.lessons_completed}/${c.lessons_total}`, hint: c.lessons_completed ? "lessons done" : "start with chapter 1" }] : []),
        ]}
        aside={c ? <ProgressRing value={c.lessons_total ? c.percent : null} label="Your progress" size={76} color={accent} /> : undefined}
      />

      <Panel title="Chapters" subtitle={chapters.length ? `${plural(chapters.length, "chapter")} in learning order` : undefined} flush>
        {chapters.length ? (
          <ol className="divide-y divide-line">
            {chapters.map((ch, i) => (
              <li key={ch.id} className={rowClass}>
                <span aria-hidden className="grid size-10 shrink-0 place-items-center rounded-xl text-sm font-semibold tabular-nums ring-1 ring-line" style={tintTile(subject.color)}>
                  {i + 1}
                </span>
                <div className="min-w-0 flex-1">
                  <Link href={`/app/chapters/${ch.url_slug ?? ch.id}`} className={rowLinkClass}>{ch.title}</Link>
                  {ch.description && <p className="mt-0.5 line-clamp-2 text-[13px] text-ink-2">{ch.description}</p>}
                  <p className={`mt-1 text-xs ${ch.lessons_count ? "text-ink-3" : "font-medium text-warning"}`}>
                    {ch.lessons_count ? plural(ch.lessons_count, "lesson") : "No lessons yet"}
                  </p>
                </div>
                <RowArrow />
              </li>
            ))}
          </ol>
        ) : (
          <EmptyState icon="📖" title="No chapters yet" hint="No chapters have been published for this subject yet." />
        )}
      </Panel>
    </div>
  );
}
