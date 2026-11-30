"use client";

import { useParams, useRouter } from "next/navigation";
import { useEffect } from "react";
import {
  DetailList,
  PageHero,
  Panel,
  StatusPill,
  Trail,
} from "@/components/kit";
import { mediaUrlBrowser } from "@/lib/media-browser";
import { fileNameOf } from "@/lib/signed-file";
import type { studentApi } from "@/lib/student-api";
import {
  ASSIGNMENT_STATUS,
  daysDiff,
  daysMessage,
  dueLabel,
  groupOf,
  mjYtime,
} from "../status";
import { SubmitForm } from "./submit-form";
import { plural } from "../../parts";
import { usePageData } from "@/components/browser-page";

/** 2026-11-30: loaded in the browser (not in legacy). The hand-in with a file stays a Server Action. */
export function StudentAssignmentClient() {
  // useParams keeps non-ASCII slugs percent-encoded: decode before re-encoding (Hindi lesson slugs 404ed).
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const { data, gate, reload } = usePageData<
    Awaited<ReturnType<typeof studentApi.assignment>>
  >(`/student/assignments/${encodeURIComponent(decodeURIComponent(id))}`, {}, "this assignment");
  const slug = data?.assignment.slug;
  // Old numeric links go to the slug URL (lib/canonical.ts did this on the server).
  useEffect(() => {
    if (slug && /^\d+$/.test(id))
      router.replace(`/app/assignments/${encodeURIComponent(slug)}`);
  }, [slug, id, router]);
  if (gate || !data) return gate;
  const { assignment: a, status, submission } = data;
  const s = ASSIGNMENT_STATUS[status] ?? ASSIGNMENT_STATUS.pending;
  const left = submission ? "" : daysMessage(daysDiff(a.due_date));
  // Legacy `/media/...` paths resolve against the legacy files; signed links pass through.
  const attachment = mediaUrlBrowser(a.attachment_url);
  const submitted = mediaUrlBrowser(submission?.file_url);

  const overdue = groupOf(status) === "overdue";

  return (
    <div className="space-y-6">
      <Trail
        items={[
          { href: "/app/assignments", label: "Assignments" },
          { label: a.title },
        ]}
      />
      <PageHero
        eyebrow={a.subject ?? "Assignment"}
        title={a.title}
        subtitle={
          left ? (
            <span
              className={`font-semibold ${overdue ? "text-danger" : "text-primary-dark"}`}
            >
              {overdue ? "⚠️" : "⏱"} {left}
            </span>
          ) : undefined
        }
        actions={<StatusPill tone={s.tone}>{s.label}</StatusPill>}
        details={[
          ["Teacher", a.teacher ?? "—"],
          ["Due", dueLabel(a.due_date)],
          ["Marks", plural(a.max_marks, "mark")],
          ...(submission?.status === "graded"
            ? ([
                [
                  "Score",
                  <b key="s" className="text-success">
                    {submission.score}/{a.max_marks}
                  </b>,
                ],
              ] as [string, React.ReactNode][])
            : []),
        ]}
      />
      <div className="grid gap-6 [&>*]:min-w-0 lg:grid-cols-[3fr_2fr] lg:items-start">
        <Panel title="Instructions">
          <p className="whitespace-pre-line text-sm leading-relaxed text-ink">
            {a.description || "No instructions."}
          </p>
          {attachment && (
            <a
              href={attachment}
              target="_blank"
              rel="noopener"
              className="mt-4 inline-flex items-center gap-2 rounded-lg bg-primary-light px-3 py-2 text-sm font-medium text-ink ring-1 ring-line hover:ring-primary"
            >
              📎 Open attachment
            </a>
          )}
        </Panel>
        <div className="space-y-6">
          {submission && (
            <Panel
              title="Your submission"
              action={
                <StatusPill
                  tone={submission.status === "graded" ? "success" : "neutral"}
                >
                  <span className="capitalize">{submission.status}</span>
                </StatusPill>
              }
            >
              <DetailList
                items={[["Submitted", mjYtime(submission.submitted_at)]]}
              />
              {submission.note && (
                <p className="mt-3 whitespace-pre-line rounded-lg bg-page px-3 py-2 text-sm text-ink ring-1 ring-line">
                  {submission.note}
                </p>
              )}
              {submitted && (
                <a
                  href={submitted}
                  target="_blank"
                  rel="noopener"
                  className="mt-3 block truncate text-sm font-medium text-primary-dark underline"
                >
                  📎 {fileNameOf(submitted)}
                </a>
              )}
              {submission.status === "graded" && (
                <div className="mt-4 rounded-xl bg-success/10 p-4 text-sm ring-1 ring-success/25">
                  <p className="font-semibold text-success">
                    🎉 Score: {submission.score}/{a.max_marks}
                  </p>
                  {submission.feedback && (
                    <p className="mt-1 text-ink">“{submission.feedback}”</p>
                  )}
                </div>
              )}
            </Panel>
          )}
          <Panel title={submission ? "Resubmit" : "Submit your work"}>
            <SubmitForm
              assignmentId={a.id}
              hasSubmission={!!submission}
              onSaved={reload}
              initialNote={submission?.note ?? ""}
            />
          </Panel>
        </div>
      </div>
    </div>
  );
}
