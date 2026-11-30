"use client";

import { useParams, useRouter } from "next/navigation";
import { useEffect } from "react";
import { PageSkeleton } from "@/components/browser-page";
import { browserApi } from "@/lib/browser-api";
import type { contentApi } from "@/lib/content-api";
import { quizPath } from "@/lib/quiz-path";

// 2026-11-30: loaded in the browser (not in legacy)

/**
 * /quizzes/<x> (not in legacy, 2026-11-29): a subject's url_slug opens the list filtered to it; anything else is an
 * old quiz link (/quizzes/<quiz slug or id>) and moves to /quizzes/<subject>/<quiz>.
 */
export function SegmentClient() {
  const router = useRouter();
  const { subject: ref = "" } = useParams<{ subject: string }>();
  useEffect(() => {
    let live = true;
    browserApi<Awaited<ReturnType<typeof contentApi.quiz>>>(
      `/content/tests/${encodeURIComponent(ref)}`,
    ).then(
      ({ data: { quiz, subjects } }) =>
        live &&
        router.replace(
          quizPath(
            quiz,
            subjects.find((x) => x.id === quiz.subject_id),
          ),
        ),
      () =>
        live && router.replace(`/app/tests?subject=${encodeURIComponent(ref)}`),
    );
    return () => {
      live = false;
    };
  }, [ref, router]);
  return <PageSkeleton />;
}
