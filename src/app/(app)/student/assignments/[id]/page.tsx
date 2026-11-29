import { DetailList, PageHero, Panel, StatusPill, Trail } from "@/components/kit";
import { canonical } from "@/lib/canonical";
import { mediaUrl } from "@/lib/media";
import { fileNameOf } from "@/lib/signed-file";
import { studentApi } from "@/lib/student-api";
import { ASSIGNMENT_STATUS, daysDiff, daysMessage, dueLabel, groupOf, mjYtime } from "../status";
import { SubmitForm } from "./submit-form";
import { plural } from "../../parts";

export default async function StudentAssignmentPage({ params }: PageProps<"/student/assignments/[id]">) {
  const { id } = await params;
  const { assignment: a, status, submission } = await studentApi.assignment(id);
  canonical(id, a.slug, "/app/assignments");
  const s = ASSIGNMENT_STATUS[status] ?? ASSIGNMENT_STATUS.pending;
  const left = submission ? "" : daysMessage(daysDiff(a.due_date));
  // Legacy `/media/...` paths resolve against the legacy files; signed links pass through.
  const attachment = mediaUrl(a.attachment_url);
  const submitted = mediaUrl(submission?.file_url);

  const overdue = groupOf(status) === "overdue";

  return (
    <div className="space-y-6">
      <Trail items={[{ href: "/app/assignments", label: "Assignments" }, { label: a.title }]} />
      <PageHero
        eyebrow={a.subject ?? "Assignment"}
        title={a.title}
        subtitle={left ? <span className={`font-semibold ${overdue ? "text-danger" : "text-primary-dark"}`}>{overdue ? "⚠️" : "⏱"} {left}</span> : undefined}
        actions={<StatusPill tone={s.tone}>{s.label}</StatusPill>}
        details={[
          ["Teacher", a.teacher ?? "—"],
          ["Due", dueLabel(a.due_date)],
          ["Marks", plural(a.max_marks, "mark")],
          ...(submission?.status === "graded" ? ([["Score", <b key="s" className="text-success">{submission.score}/{a.max_marks}</b>]] as [string, React.ReactNode][]) : []),
        ]}
      />
      <div className="grid gap-6 [&>*]:min-w-0 lg:grid-cols-[3fr_2fr] lg:items-start">
        <Panel title="Instructions">
          <p className="whitespace-pre-line text-sm leading-relaxed text-ink">{a.description || "No instructions."}</p>
          {attachment && (
            <a href={attachment} target="_blank" rel="noopener" className="mt-4 inline-flex items-center gap-2 rounded-lg bg-primary-light px-3 py-2 text-sm font-medium text-ink ring-1 ring-line hover:ring-primary">
              📎 Open attachment
            </a>
          )}
        </Panel>
        <div className="space-y-6">
          {submission && (
            <Panel title="Your submission" action={<StatusPill tone={submission.status === "graded" ? "success" : "neutral"}><span className="capitalize">{submission.status}</span></StatusPill>}>
              <DetailList items={[["Submitted", mjYtime(submission.submitted_at)]]} />
              {submission.note && <p className="mt-3 whitespace-pre-line rounded-lg bg-page px-3 py-2 text-sm text-ink ring-1 ring-line">{submission.note}</p>}
              {submitted && (
                <a href={submitted} target="_blank" rel="noopener" className="mt-3 block truncate text-sm font-medium text-primary-dark underline">
                  📎 {fileNameOf(submitted)}
                </a>
              )}
              {submission.status === "graded" && (
                <div className="mt-4 rounded-xl bg-success/10 p-4 text-sm ring-1 ring-success/25">
                  <p className="font-semibold text-success">🎉 Score: {submission.score}/{a.max_marks}</p>
                  {submission.feedback && <p className="mt-1 text-ink">“{submission.feedback}”</p>}
                </div>
              )}
            </Panel>
          )}
          <Panel title={submission ? "Resubmit" : "Submit your work"}>
            <SubmitForm assignmentId={a.id} hasSubmission={!!submission} initialNote={submission?.note ?? ""} />
          </Panel>
        </div>
      </div>
    </div>
  );
}
