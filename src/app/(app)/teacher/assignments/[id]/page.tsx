import { ProgressRing } from "@/components/charts/ProgressRing";
import { EmptyState, PageHero, Panel, Segmented, StatusPill, Trail } from "@/components/kit";
import { canonical } from "@/lib/canonical";
import { mediaUrl } from "@/lib/media";
import { fileNameOf } from "@/lib/signed-file";
import { teacherApi } from "@/lib/teacher-api";
import { Avatar, dueState, dueText, plural } from "../../parts";
import { GradeForm } from "./grade-form";

const STATUS_PILL: Record<string, { label: string; tone: "success" | "warning" | "neutral" }> = {
  graded: { label: "Graded", tone: "success" },
  submitted: { label: "To grade", tone: "warning" },
  pending: { label: "Not submitted", tone: "neutral" },
};
const statusPill = (status: string) =>
  STATUS_PILL[status] ?? { label: status.charAt(0).toUpperCase() + status.slice(1).replace(/_/g, " "), tone: "neutral" as const };

const TABS = [["", "All"], ["grade", "To grade"], ["graded", "Graded"], ["missing", "Not submitted"]] as const;

export default async function AssignmentPage({ params, searchParams }: PageProps<"/teacher/assignments/[id]">) {
  const { id } = await params;
  const { assignment: a, roster } = await teacherApi.assignment(id);
  canonical(id, a.slug, "/app/assignments");
  const sp = await searchParams;
  const show = TABS.some(([k]) => k && k === sp.show) ? (sp.show as string) : "";
  const subs = new Map(a.submissions.map((s) => [s.id, s]));
  const submitted = roster.filter((r) => r.submission_id).length;
  const graded = roster.filter((r) => r.graded).length;
  const tab = (r: (typeof roster)[number]) => (r.graded ? "graded" : r.submission_id ? "grade" : "missing");
  const count = (k: string) => roster.filter((r) => !k || tab(r) === k).length;
  // Work to grade first, then graded, then students who have not handed in (each in roster order).
  const ORDER = { grade: 0, graded: 1, missing: 2 };
  const shown = roster.filter((r) => !show || tab(r) === show).toSorted((x, y) => ORDER[tab(x)] - ORDER[tab(y)]);
  const scores = roster.filter((r) => r.graded && r.score !== null).map((r) => r.score as number);
  const avg = scores.length ? Math.round((scores.reduce((n, x) => n + x, 0) / scores.length) * 10) / 10 : null;
  // Legacy `/media/...` paths resolve against the legacy files; signed links pass through.
  const attachment = mediaUrl(a.attachment_url);
  const classLabel = `Grade ${a.klass.grade} - ${a.klass.section}`;
  const here = `/app/assignments/${a.slug ?? a.id}`;

  return (
    <div className="space-y-6">
      <Trail items={[{ href: "/app/assignments", label: "Assignments" }, { label: classLabel }, { label: a.title }]} />
      <PageHero
        icon="📝"
        eyebrow="Assignment"
        title={a.title}
        chips={[{ label: classLabel, tone: "brand" }, ...(a.subject ? [{ label: a.subject.name }] : []), { label: plural(a.max_marks, "mark"), tone: "outline" as const }]}
        details={[
          ["Due", dueText(a.due_date)],
          ["Status", dueState(a.due_date).pill],
          ["Attachment", attachment ? <a key="att" href={attachment} target="_blank" rel="noopener" className="font-medium text-primary-dark underline">Open attachment</a> : "None"],
        ]}
        stats={[
          { label: "Students", value: roster.length, hint: "in the class" },
          { label: "Submitted", value: submitted, hint: `${roster.length - submitted} not yet` },
          { label: "To grade", value: submitted - graded, hint: submitted - graded ? "waiting for you" : "all caught up" },
          { label: "Average score", value: avg === null ? "—" : `${avg}/${a.max_marks}`, hint: scores.length ? `over ${plural(scores.length, "graded submission")}` : "nothing graded yet" },
        ]}
        aside={<ProgressRing value={roster.length ? Math.round((graded / roster.length) * 100) : null} label="Graded" caption={`${graded} of ${roster.length}`} size={76} />}
      />

      {a.description && (
        <Panel title="Instructions">
          <p className="whitespace-pre-line text-sm leading-relaxed text-ink">{a.description}</p>
        </Panel>
      )}

      <Panel
        title="Submissions"
        subtitle={`${submitted} of ${plural(roster.length, "student")} submitted`}
        action={
          // Scrolls sideways on phones instead of pushing the panel wider.
          <div className="max-w-full overflow-x-auto">
            <Segmented label="Submission status" items={TABS.map(([k, label]) => ({ key: k || "all", href: k ? `${here}?show=${k}` : here, on: show === k, label, count: count(k) }))} />
          </div>
        }
        flush
      >
        {shown.length ? (
          <ul className="divide-y divide-line">
            {shown.map((r) => {
              const sub = r.submission_id ? subs.get(r.submission_id) : undefined;
              const file = mediaUrl(sub?.file_url);
              const pill = statusPill(r.status);
              return (
                <li key={r.student_id} className={sub ? "px-5 py-4" : "px-5 py-2.5"}>
                  <div className="flex flex-wrap items-center gap-3">
                    <Avatar name={r.name} className={sub ? "size-9 text-sm" : "size-7 text-xs"} />
                    <div className="min-w-0 flex-1">
                      <p className={sub ? "font-medium text-ink" : "text-sm text-ink-2"}>{r.name}</p>
                      {r.submitted_at && <p className="text-xs text-ink-3">Submitted {r.submitted_at}</p>}
                    </div>
                    <StatusPill tone={pill.tone}>{r.status === "graded" ? `Graded ${r.score}/${a.max_marks}` : pill.label}</StatusPill>
                  </div>
                  {sub && (
                    <div className="mt-3 space-y-3 rounded-xl bg-page/60 p-4 ring-1 ring-inset ring-line sm:ml-12">
                      {sub.note && <p className="whitespace-pre-line text-sm text-ink-2">{sub.note}</p>}
                      {file && (
                        <a href={file} target="_blank" rel="noopener" className="flex items-center gap-2 truncate text-sm font-medium text-primary-dark hover:underline">
                          <span aria-hidden>📎</span> {fileNameOf(file, "Submitted file")}
                        </a>
                      )}
                      <GradeForm submissionId={sub.id} maxMarks={a.max_marks} score={r.score} feedback={sub.feedback} />
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        ) : (
          <EmptyState
            icon="📥"
            title={roster.length ? "Nobody in this view" : "No students in this class yet"}
            hint={roster.length ? "Try another tab." : "Add students to the class first."}
          />
        )}
      </Panel>
    </div>
  );
}
