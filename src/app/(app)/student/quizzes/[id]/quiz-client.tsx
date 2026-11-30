"use client";

import { useParams, useRouter } from "next/navigation";
import { useEffect } from "react";
import { PageSkeleton, usePageData } from "@/components/browser-page";
import { Trail } from "@/components/kit";
import type { Quiz } from "@/lib/student-api";
import { QuizRunner } from "./quiz-runner";

/** 2026-11-30: loaded in the browser (not in legacy). Starting and submitting an attempt are unchanged (quiz-runner.tsx). */
export function QuizClient() {
  // useParams keeps non-ASCII slugs percent-encoded: decode before re-encoding (Hindi lesson slugs 404ed).
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const {
    data: quiz,
    gate,
    refreshing,
  } = usePageData<Quiz>(
    `/student/tests/${encodeURIComponent(decodeURIComponent(id))}`,
    {},
    "this test",
  );
  const slug = quiz?.slug;
  // Old numeric links go to the slug URL (lib/canonical.ts did this on the server).
  useEffect(() => {
    if (slug && /^\d+$/.test(id))
      router.replace(`/app/tests/${encodeURIComponent(slug)}`);
  }, [slug, id, router]);
  // The timer starts from the duration the runner mounts with: never from a cached copy.
  if (gate || !quiz) return gate;
  if (refreshing) return <PageSkeleton />;
  const where = [quiz.subject?.name, quiz.chapter?.title]
    .filter(Boolean)
    .join(" · ");
  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <Trail
        items={[{ href: "/app/tests", label: "Tests" }, { label: quiz.title }]}
      />
      <header>
        {where && (
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-ink-3">
            {where}
          </p>
        )}
        <h1 className="mt-1 text-2xl font-semibold tracking-tight text-ink sm:text-[28px]">
          {quiz.title}
        </h1>
      </header>
      <QuizRunner quiz={quiz} />
    </div>
  );
}
