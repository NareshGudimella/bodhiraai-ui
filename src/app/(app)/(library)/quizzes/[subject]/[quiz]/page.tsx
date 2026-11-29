import type { Metadata } from "next";
import { ConfirmButton } from "@/components/confirm-button";
import { DetailList, EmptyState, PageHero, Panel, StatusPill, Trail, heroPrimary, heroSecondary, tintTile } from "@/components/kit";
import { ModalButton } from "@/components/kit-dialog";
import { deleteQuestion } from "@/lib/content-actions";
import { notFound, permanentRedirect } from "next/navigation";
import { ApiError, api } from "@/lib/api";
import { seg } from "@/lib/api-path";
import { quizPath } from "@/lib/quiz-path";
import type { contentApi } from "@/lib/content-api";
import { QuestionForm } from "./question-form";
import { QuizForm } from "../../quiz-form";

export const metadata: Metadata = { title: "Test" };

const TYPE = { mcq: "Multiple choice", tf: "True / false", short: "Short answer" } as const;
const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

/** One quiz: questions outline, read-only settings with Edit, "+ Add question" in a modal (legacy content/quiz-edit; layout not in legacy). */
type QuizData = Awaited<ReturnType<typeof contentApi.quiz>>;

/** The quiz behind a short slug ("chapter-1-…" is stored as "quiz-chapter-1-…"), a full slug or an id. */
async function findQuiz(ref: string): Promise<QuizData | null> {
  for (const candidate of [`quiz-${ref}`, ref]) {
    try {
      return await api<QuizData>(`/content/tests/${seg(candidate)}`);
    } catch (e) {
      if (!(e instanceof ApiError) || e.status !== 404) throw e;
    }
  }
  return null;
}

export default async function QuizEditPage({ params }: PageProps<"/quizzes/[subject]/[quiz]">) {
  const { subject: subjectParam, quiz: ref } = await params;
  const found = await findQuiz(ref);
  if (!found) notFound();
  const { quiz, subjects, chapters } = found;
  const here = quizPath(quiz, subjects.find((x) => x.id === quiz.subject_id));
  if (here !== `/app/tests/${subjectParam}/${ref}`) permanentRedirect(here);
  const s = (n: number | null) => (n == null ? "" : String(n));
  const subject = subjects.find((x) => x.id === quiz.subject_id);
  const chapter = chapters.find((x) => x.id === quiz.chapter_id);
  const missing = quiz.readiness ?? [];
  const counts = (["mcq", "tf", "short"] as const).map((t) => [t, quiz.questions.filter((q) => q.type === t).length] as const).filter(([, n]) => n);
  const addQuestion = (className: string) => (
    <ModalButton label="+ Add question" title="Add question" description={`Question ${quiz.questions.length + 1} of “${quiz.title}”.`} className={className} size="lg">
      <QuestionForm quizId={quiz.id} />
    </ModalButton>
  );

  return (
    <div className="space-y-6">
      <Trail items={[{ href: "/app/tests", label: "Tests" }, ...(subject ? [{ href: `/app/tests?subject=${subject.url_slug ?? subject.id}`, label: subject.name }] : []), { label: quiz.title }]} />

      <PageHero
        eyebrow={subject ? `Test · ${subject.name}` : "Test"}
        title={quiz.title}
        subtitle={quiz.description}
        icon={subject?.icon || "❓"}
        accent={subject?.color || undefined}
        chips={[
          { label: quiz.is_published ? "Published" : "Draft", tone: quiz.is_published ? "success" : "warning" },
          ...(chapter ? [{ label: chapter.title, tone: "outline" as const }] : []),
          ...counts.map(([t, n]) => ({ label: `${n} ${TYPE[t].toLowerCase()}` })),
        ]}
        actions={addQuestion(heroPrimary)}
        stats={[
          { label: "Questions", value: quiz.questions.length, hint: quiz.questions.length ? "in this order" : "add the first one" },
          { label: "Total marks", value: quiz.total_marks, hint: "sum of question marks" },
          { label: "Pass marks", value: quiz.pass_marks, hint: quiz.total_marks ? `${Math.round((quiz.pass_marks / quiz.total_marks) * 100)}% of total` : "—" },
          { label: "Time limit", value: `${quiz.duration_min} min`, hint: quiz.questions.length ? `≈ ${(quiz.duration_min / quiz.questions.length).toFixed(1)} min per question` : "—" },
        ]}
      />

      <div className="grid gap-6 [&>*]:min-w-0 lg:grid-cols-[minmax(0,1fr)_340px] lg:items-start">
        <Panel flush title="Questions" subtitle={quiz.questions.length ? `${plural(quiz.questions.length, "question")} · ${plural(quiz.total_marks, "mark")}` : "Students see them in this order."} action={quiz.questions.length ? addQuestion(heroSecondary) : undefined}>
          {quiz.questions.length ? (
            <ol className="divide-y divide-line">
              {quiz.questions.map((q, i) => (
                <li key={q.id} className="flex items-start gap-4 px-5 py-4">
                  <span aria-hidden className="grid size-9 shrink-0 place-items-center rounded-lg text-sm font-semibold tabular-nums" style={tintTile(subject?.color)}>{i + 1}</span>
                  <div className="min-w-0 flex-1 space-y-2 text-sm">
                    <p className="whitespace-pre-line font-medium text-ink">{q.body}</p>
                    {!!q.options?.length && (
                      <ul className="grid gap-1.5 sm:grid-cols-2">
                        {q.options.map((o) => {
                          const right = q.correct_answer?.includes(o.key);
                          return (
                            <li key={o.key} className={`flex items-start gap-2 rounded-lg px-2.5 py-1.5 ring-1 ring-inset ${right ? "bg-success/10 font-medium text-success ring-success/25" : "bg-page text-ink-2 ring-line"}`}>
                              <span className="font-semibold">{o.key}</span>
                              <span className="min-w-0 break-words">{o.text}</span>
                              {right && <span className="sr-only">(correct)</span>}
                            </li>
                          );
                        })}
                      </ul>
                    )}
                    <p className="flex flex-wrap items-center gap-3 text-xs text-ink-3">
                      <StatusPill tone="neutral">{TYPE[q.type]}</StatusPill>
                      <span>{plural(q.marks, "mark")}</span>
                      <span>Answer: <span className="font-medium text-ink-2">{q.correct_answer?.join(", ") || "—"}</span></span>
                    </p>
                    {q.explanation && <p className="rounded-lg bg-page px-3 py-2 text-xs text-ink-2 ring-1 ring-line">{q.explanation}</p>}
                  </div>
                  <ConfirmButton
                    action={deleteQuestion.bind(null, q.id)}
                    message={`Remove question ${i + 1}? This can't be undone.`}
                    className="rounded-lg px-2 py-1 text-xs font-medium text-ink-3 ring-1 ring-line transition hover:bg-danger-light hover:text-danger"
                  >
                    Remove
                  </ConfirmButton>
                </li>
              ))}
            </ol>
          ) : (
            <EmptyState icon="❓" title="No questions yet" hint="Add the first one: multiple choice, true / false or short answer." action={addQuestion(heroPrimary)} />
          )}
        </Panel>

        <div className="space-y-6">
          {/* not in legacy (2026-11-29): what the API checks before it lets the quiz be published. */}
          <Panel title="Publishing" subtitle={missing.length ? (quiz.is_published ? "Published before these checks; fix to keep it complete." : "Complete these to publish.") : undefined}>
            {missing.length ? (
              <div className="space-y-3">
                {quiz.is_published && <StatusPill tone="warning">Needs attention</StatusPill>}
                <ul className="space-y-1.5 text-sm">
                  {missing.map((m) => (
                    <li key={m} className="flex items-start gap-2 rounded-lg bg-warning-light px-2.5 py-1.5 text-warning ring-1 ring-inset ring-warning/25">
                      <span aria-hidden>⚠</span>
                      <span className="min-w-0">{m}</span>
                    </li>
                  ))}
                </ul>
              </div>
            ) : (
              <p className="flex items-center gap-2 text-sm font-medium text-success"><span aria-hidden>✓</span> Ready to publish</p>
            )}
          </Panel>

          <Panel
            title="Test settings"
            action={
              <ModalButton label="Edit" title="Test settings" description="Title, subject, chapter, timing and status." className={heroSecondary}>
                <QuizForm
                  quizId={quiz.id}
                  subjects={subjects}
                  chapters={chapters}
                  readiness={missing}
                  initial={{
                    title: quiz.title,
                    description: quiz.description ?? "",
                    subject_id: s(quiz.subject_id),
                    chapter_id: s(quiz.chapter_id),
                    duration_min: s(quiz.duration_min),
                    pass_marks: s(quiz.pass_marks),
                    is_published: quiz.is_published ? "1" : "0",
                  }}
                />
              </ModalButton>
            }
          >
            <DetailList
              items={[
                ["Status", <StatusPill key="s" tone={quiz.is_published ? "success" : "warning"}>{quiz.is_published ? "Published" : "Draft"}</StatusPill>],
                ["Subject", subject ? `${subject.name}${subject.grade ? ` (Grade ${subject.grade})` : ""}` : "—"],
                ["Chapter", chapter?.title ?? "—"],
                ["Time limit", `${quiz.duration_min} min`],
                ["Pass marks", `${quiz.pass_marks} of ${quiz.total_marks}`],
                ["Description", quiz.description || <span key="d" className="text-ink-3">None</span>],
              ]}
            />
          </Panel>
        </div>
      </div>
    </div>
  );
}
