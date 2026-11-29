import Link from "next/link";
import { ModalButton } from "@/components/kit-dialog";
import { Card, Empty, PageHeader, Pill, SectionTitle, buttonClass } from "@/components/ui";
import { cardTone } from "@/lib/appearance";
import { canonical } from "@/lib/canonical";
import { superApi } from "@/lib/super-api";
import { SyllabusChapterForm } from "../../subject-form";
import { requireRole } from "@/lib/dal";
import { CONTENT } from "@/lib/roles";
import { notFound, permanentRedirect } from "next/navigation";
import { syllabusPath, variantSeg } from "@/lib/boards";
import { curriculumAt, findLegacySyllabus, matchVariant } from "@/lib/curriculum";

export default async function SyllabusSubjectPage({ params }: PageProps<"/super/curriculum/[board]/[grade]/[syllabus]/subjects/[subjectId]">) {
  await requireRole(...CONTENT);
  const { board: boardParam, grade: gradeParam, syllabus: variant, subjectId } = await params;
  const { board, grade, rows } = await curriculumAt(boardParam, gradeParam);
  if (!board || !grade) notFound();
  const row = matchVariant(rows, variant) ?? findLegacySyllabus(rows, variant);
  if (!row) notFound();
  const { syllabus, subject, chapters } = await superApi.syllabusSubject(String(row.id), subjectId);
  const base = `${syllabusPath(syllabus)}/subjects`;
  if (variantSeg(row) !== variant) permanentRedirect(`${base}/${subject.url_slug ?? subjectId}`);
  canonical(subjectId, subject.url_slug, base);
  return (
    <>
      <PageHeader
        back={{ href: syllabusPath(syllabus), label: syllabus.name }}
        title={`${subject.icon ?? ""} ${subject.name}`.trim()}
        action={
          <div className="flex flex-wrap items-center gap-4">
            <Link href={`/app/subjects/${subject.url_slug ?? subject.id}`} className="text-sm text-primary underline">Open in the content library</Link>
            <ModalButton label="+ Add chapter" title="Add chapter" description={`To ${subject.name}.`} className={buttonClass}>
              <SyllabusChapterForm syllabusId={syllabus.id} subjectId={subject.id} />
            </ModalButton>
          </div>
        }
      />
      <section>
        <SectionTitle>Chapters · {chapters.length}</SectionTitle>
        {chapters.length ? (
          <ol className="space-y-2">
            {chapters.map((c, i) => (
              <li key={c.id}>
                <Link href={`/app/chapters/${c.url_slug ?? c.id}`} className="block">
                  <Card className="ccard flex items-center justify-between gap-3 p-3 pl-4 transition hover:ring-primary" style={cardTone(i)}>
                    <span className="min-w-0">
                      <span className="block font-medium text-ink">{c.title}</span>
                      <span className="block text-xs text-ink-3">{c.lessons_count} lessons</span>
                    </span>
                    <Pill tone={c.is_published ? "success" : "neutral"}>{c.is_published ? "Published" : "Draft"}</Pill>
                  </Card>
                </Link>
              </li>
            ))}
          </ol>
        ) : <Empty>No chapters yet.</Empty>}
      </section>
    </>
  );
}
