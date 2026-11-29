import { permanentRedirect, redirect } from "next/navigation";
import { contentApi } from "@/lib/content-api";
import { quizPath } from "@/lib/quiz-path";

/**
 * /quizzes/<x> (not in legacy, 2026-11-29): a subject's url_slug opens the list filtered to it; anything else is an
 * old quiz link (/quizzes/<quiz slug or id>) and moves to /quizzes/<subject>/<quiz>.
 */
export default async function QuizzesSegment({ params }: PageProps<"/quizzes/[subject]">) {
  const { subject: ref } = await params;
  const { quiz, subjects } = await contentApi.quiz(ref).catch(() => ({ quiz: null, subjects: [] as Awaited<ReturnType<typeof contentApi.quiz>>["subjects"] }));
  if (quiz) permanentRedirect(quizPath(quiz, subjects.find((x) => x.id === quiz.subject_id)));
  redirect(`/app/tests?subject=${encodeURIComponent(ref)}`);
}
