import { ProgressRing } from "@/components/charts/ProgressRing";
import { EmptyState, Panel, StatusPill, heroPrimary } from "@/components/kit";
import { canonical } from "@/lib/canonical";
import { startChat } from "@/lib/inbox-actions";
import { parentApi } from "@/lib/parent-api";
import { ChildHeader, PercentBars, plural } from "./child-header";

const STATUS: Record<string, string> = { completed: "Completed", in_progress: "In progress" };

export default async function ChildPage({ params }: PageProps<"/parent/children/[id]">) {
  const { id } = await params;
  const { student, stats, recent_lessons, recent_quizzes } = await parentApi.child(id);
  canonical(id, student.public_id, "/children");
  return (
    <div className="space-y-6">
      <ChildHeader
        id={student.public_id ?? id}
        current=""
        student={student}
        school={student.school?.name}
        actions={
          <form action={startChat.bind(null, "with-teacher", student.id)}>
            <button className={heroPrimary}>💬 Chat with Teacher</button>
          </form>
        }
        stats={[
          { label: "Attendance", value: `${stats.attendance_percent}%`, hint: stats.attendance_total ? `${stats.attendance_present}/${stats.attendance_total} days present` : "No days recorded yet" },
          { label: "Quiz average", value: `${stats.avg_quiz_percent}%`, hint: stats.quizzes_attempted ? plural(stats.quizzes_attempted, "quiz", "quizzes") : "No quizzes yet" },
          { label: "Lessons", value: `${stats.lessons_completed}/${stats.lessons_started}`, hint: "completed / started" },
          { label: "Pending work", value: stats.pending_assignments, hint: stats.pending_assignments ? plural(stats.pending_assignments, "assignment") + " to submit" : "All caught up" },
        ]}
        aside={<ProgressRing value={stats.attendance_total ? stats.attendance_percent : null} label="Attendance" size={76} />}
      />
      <div className="grid gap-6 [&>*]:min-w-0 lg:grid-cols-2">
        <Panel title="Recent lessons" subtitle="What your child opened most recently." flush>
          {recent_lessons.length ? (
            <ul className="divide-y divide-line">
              {recent_lessons.map((l, i) => (
                <li key={i} className="px-5 py-3.5">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="font-medium text-ink">{l.title}</p>
                      <p className="text-xs text-ink-3">{[l.subject, l.last_viewed_at].filter(Boolean).join(" · ")}</p>
                    </div>
                    <StatusPill tone={l.status === "completed" ? "success" : "warning"}>{STATUS[l.status] ?? l.status}</StatusPill>
                  </div>
                  <div className="mt-2 flex items-center gap-3">
                    <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-line">
                      <div className={`h-full rounded-full ${l.status === "completed" ? "bg-success" : "bg-primary"}`} style={{ width: `${Math.min(100, l.progress)}%` }} />
                    </div>
                    <span className="w-9 text-right text-xs tabular-nums text-ink-3">{l.progress}%</span>
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <EmptyState icon="📖" title="No lessons opened yet" hint="Lessons your child starts will show here." />
          )}
        </Panel>
        <Panel title="Recent quizzes" subtitle="Latest scores, newest first." flush>
          {recent_quizzes.length ? (
            <>
              <div className="border-b border-line px-5 pt-4 pb-2">
                <PercentBars label="Recent quiz scores, oldest to newest" bars={recent_quizzes.toReversed().map((q, i) => ({ key: String(i), label: q.subject ?? `Quiz ${i + 1}`, value: q.percent }))} />
              </div>
              <ul className="divide-y divide-line">
                {recent_quizzes.map((q, i) => (
                  <li key={i} className="flex items-center justify-between gap-3 px-5 py-3">
                    <span className="min-w-0">
                      <span className="block truncate font-medium text-ink">{q.title}</span>
                      <span className="block text-xs text-ink-3">{[q.subject, q.submitted_at].filter(Boolean).join(" · ")}</span>
                    </span>
                    <span className="shrink-0 text-base font-semibold tabular-nums text-ink">{q.percent}%</span>
                  </li>
                ))}
              </ul>
            </>
          ) : (
            <EmptyState icon="📝" title="No quizzes taken yet" hint="Scores appear here after your child submits a quiz." />
          )}
        </Panel>
      </div>
    </div>
  );
}
