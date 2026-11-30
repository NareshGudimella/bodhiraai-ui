"use client";

import Link from "next/link";
import { notFound, useParams, useRouter } from "next/navigation";
import { useEffect } from "react";
import { usePageData } from "@/components/browser-page";
import { ModalButton } from "@/components/kit-dialog";
import {
  Card,
  Empty,
  PageHeader,
  Pill,
  SectionTitle,
  buttonClass,
} from "@/components/ui";
import { cardTone } from "@/lib/appearance";
import type { superApi } from "@/lib/super-api";
import { SyllabusChapterForm } from "../../subject-form";
import { syllabusPath, variantSeg } from "@/lib/boards";
import { useCurriculum } from "../../../../../use-curriculum";

// 2026-11-30: loaded in the browser (not in legacy)
type Detail = Awaited<ReturnType<typeof superApi.syllabusSubject>>;

export function SyllabusSubjectClient() {
  const {
    board: boardParam = "",
    grade: gradeParam = "",
    syllabus: variant = "",
    subjectId = "",
  } = useParams<{
    board: string;
    grade: string;
    syllabus: string;
    subjectId: string;
  }>();
  const router = useRouter();
  const c = useCurriculum(boardParam, gradeParam, variant);
  const row = c.ready ? c.row : undefined;
  const detail = usePageData<Detail>(
    row
      ? `/super/syllabi/${row.id}/subjects/${encodeURIComponent(subjectId)}`
      : null,
    {},
    "this subject",
  );
  const base = detail.data
    ? `${syllabusPath(detail.data.syllabus)}/subjects`
    : "";
  const slug = detail.data?.subject.url_slug;
  // A wrong year/term segment or an old numeric id goes to the canonical URL (the server did this with permanentRedirect).
  const target =
    !detail.data || !row
      ? null
      : variantSeg(row) !== variant
        ? `${base}/${slug ?? subjectId}`
        : slug && /^\d+$/.test(subjectId)
          ? `${base}/${encodeURIComponent(slug)}`
          : null;
  useEffect(() => {
    if (target) router.replace(target);
  }, [target, router]);
  if (!c.ready) return c.gate;
  if (!c.board || !c.grade || !row) notFound();
  if (!detail.data) return detail.gate;
  const { syllabus, subject, chapters } = detail.data;
  const reload = () => void detail.reload();
  return (
    <>
      <title>{`${subject.name} · Bodhira`}</title>
      <PageHeader
        back={{ href: syllabusPath(syllabus), label: syllabus.name }}
        title={`${subject.icon ?? ""} ${subject.name}`.trim()}
        action={
          <div className="flex flex-wrap items-center gap-4">
            <Link
              href={`/app/subjects/${subject.url_slug ?? subject.id}`}
              className="text-sm text-primary underline"
            >
              Open in the content library
            </Link>
            <ModalButton
              label="+ Add chapter"
              title="Add chapter"
              description={`To ${subject.name}.`}
              className={buttonClass}
            >
              <SyllabusChapterForm
                syllabusId={syllabus.id}
                subjectId={subject.id}
                onDone={reload}
              />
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
                <Link
                  href={`/app/chapters/${c.url_slug ?? c.id}`}
                  className="block"
                >
                  <Card
                    className="ccard flex items-center justify-between gap-3 p-3 pl-4 transition hover:ring-primary"
                    style={cardTone(i)}
                  >
                    <span className="min-w-0">
                      <span className="block font-medium text-ink">
                        {c.title}
                      </span>
                      <span className="block text-xs text-ink-3">
                        {c.lessons_count} lessons
                      </span>
                    </span>
                    <Pill tone={c.is_published ? "success" : "neutral"}>
                      {c.is_published ? "Published" : "Draft"}
                    </Pill>
                  </Card>
                </Link>
              </li>
            ))}
          </ol>
        ) : (
          <Empty>No chapters yet.</Empty>
        )}
      </section>
    </>
  );
}
