import { Trail } from "@/components/kit";
import { canonical } from "@/lib/canonical";
import { studentApi } from "@/lib/student-api";
import { QuizRunner } from "./quiz-runner";

export default async function QuizPage({ params }: PageProps<"/student/quizzes/[id]">) {
  const { id } = await params;
  const quiz = await studentApi.quiz(id);
  canonical(id, quiz.slug, "/app/tests");
  const where = [quiz.subject?.name, quiz.chapter?.title].filter(Boolean).join(" · ");
  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <Trail items={[{ href: "/app/tests", label: "Tests" }, { label: quiz.title }]} />
      <header>
        {where && <p className="text-xs font-semibold uppercase tracking-[0.14em] text-ink-3">{where}</p>}
        <h1 className="mt-1 text-2xl font-semibold tracking-tight text-ink sm:text-[28px]">{quiz.title}</h1>
      </header>
      <QuizRunner quiz={quiz} />
    </div>
  );
}
