import Link from "next/link";
import { EmptyState, PageHero, Panel, Segmented, StatusPill } from "@/components/kit";
import { Pagination } from "@/components/list-tools";
import { mediaUrl } from "@/lib/media";
import { fileNameOf } from "@/lib/signed-file";
import { teacherApi } from "@/lib/teacher-api";
import { GradeForm } from "../assignments/[id]/grade-form";
import { Avatar, plural } from "../parts";

/** not in legacy (2026-11-29): every hand-in to the teacher's assignments, graded right here. */

const when = (iso: string | null) =>
  iso ? new Intl.DateTimeFormat("en-IN", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Kolkata" }).format(new Date(iso)) : "–";

export default async function GradingQueue({ searchParams }: PageProps<"/teacher/grading">) {
  const sp = await searchParams;
  const status = sp.show === "graded" ? "graded" : "pending";
  const page = Math.max(1, Number(sp.page) || 1);
  const { items, meta } = await teacherApi.submissions(status, page);
  const late = items.filter((s) => s.late).length;

  return (
    <div className="space-y-6">
      <PageHero
        eyebrow="Teaching"
        title="Grading"
        subtitle={meta.pending ? `${plural(meta.pending, "submission")} waiting for marks, oldest first.` : "You're all caught up."}
        actions={<Link href="/app/assignments" className="kbtn2 rounded-lg bg-card px-3 py-2 text-sm font-medium text-ink ring-1 ring-line transition hover:bg-primary-light">All assignments</Link>}
        stats={[
          { label: "To grade", value: meta.pending, hint: meta.pending ? "handed in, not marked" : "nothing waiting" },
          { label: "Graded", value: meta.graded, hint: "all time" },
          { label: "Late on this page", value: late, hint: "handed in after the due date" },
        ]}
      />

      <Panel
        flush
        title={status === "pending" ? "Waiting for marks" : "Graded"}
        subtitle={plural(meta.total, "submission")}
        action={
          <Segmented
            label="Show"
            items={[
              { key: "pending", href: "/app/grading", on: status === "pending", label: "To grade", count: meta.pending },
              { key: "graded", href: "/app/grading?show=graded", on: status === "graded", label: "Graded", count: meta.graded },
            ]}
          />
        }
      >
        {items.length ? (
          <ul className="divide-y divide-line">
            {items.map((s) => {
              const file = mediaUrl(s.file_url);
              return (
                <li key={s.id} className="grid gap-4 px-5 py-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,26rem)]">
                  <div className="flex min-w-0 gap-3">
                    <Avatar src={mediaUrl(s.student.avatar)} name={s.student.name} className="size-10 text-sm" />
                    <div className="min-w-0 space-y-1">
                      <p className="text-sm">
                        <Link href={`/app/students/${s.student.public_id ?? s.student.id}`} className="font-medium text-ink hover:underline">{s.student.name}</Link>
                        <span className="text-ink-3"> · </span>
                        <Link href={`/app/assignments/${s.assignment.slug ?? s.assignment.id}`} className="text-ink-2 hover:underline">{s.assignment.title}</Link>
                      </p>
                      <p className="text-xs text-ink-3">
                        {[s.assignment.class, s.assignment.subject, `Handed in ${when(s.submitted_at)}`].filter(Boolean).join(" · ")}
                      </p>
                      <div className="flex flex-wrap gap-1.5">
                        {s.late && <StatusPill tone="danger">Late</StatusPill>}
                        {s.graded_at ? <StatusPill tone="success">Graded {s.score ?? "–"}/{s.assignment.max_marks ?? "–"}</StatusPill> : <StatusPill tone="warning">To grade</StatusPill>}
                      </div>
                      {s.note && <p className="line-clamp-4 whitespace-pre-line text-sm text-ink-2">{s.note}</p>}
                      {file && (
                        <a href={file} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-sm font-medium text-primary-dark hover:underline">
                          <span aria-hidden>📎</span> {fileNameOf(file, "Submitted file")}
                        </a>
                      )}
                    </div>
                  </div>
                  <GradeForm submissionId={s.id} maxMarks={s.assignment.max_marks ?? 100} score={s.score} feedback={s.feedback} />
                </li>
              );
            })}
          </ul>
        ) : (
          <EmptyState icon="📥" title={status === "pending" ? "Nothing to grade" : "Nothing graded yet"} hint={status === "pending" ? "New hand-ins from your classes land here." : "Marked work shows up here."} />
        )}
        {meta.last_page > 1 && (
          <div className="border-t border-line px-5 py-3">
            <Pagination base="/app/grading" params={new URLSearchParams(status === "graded" ? { show: "graded" } : {})} page={meta.current_page} lastPage={meta.last_page} total={meta.total} perPage={20} />
          </div>
        )}
      </Panel>
    </div>
  );
}
