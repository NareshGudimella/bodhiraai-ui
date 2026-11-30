"use client";

import { useParams, useSearchParams } from "next/navigation";
import { ProgressRing } from "@/components/charts/ProgressRing";
import { EmptyState, Panel, Segmented, StatusPill } from "@/components/kit";
import type { parentApi } from "@/lib/parent-api";
import { usePageData, useCanonical } from "@/components/browser-page";
import ParentLoading from "@/app/(app)/parent/loading";
import { ChildHeader, plural } from "../child-header";

type Data = Awaited<ReturnType<typeof parentApi.assignments>>;

const TONE: Record<string, "success" | "warning" | "danger" | "neutral"> = {
  graded: "success",
  submitted: "neutral",
  pending: "warning",
  missed: "danger",
};
const FILTERS = ["graded", "submitted", "pending", "missed"] as const;

/** 2026-11-30: loaded in the browser (not in legacy). */
export function ChildAssignmentsClient() {
  const { id } = useParams<{ id: string }>();
  const sp = useSearchParams().get("status");
  const status = FILTERS.find((f) => f === sp) ?? "";
  const { data, gate } = usePageData<Data>(
    `/parent/children/${encodeURIComponent(id)}/assignments`,
    undefined,
    "this page",
    <ParentLoading />,
  );
  // (The server version built this redirect as /app/children/<ref>/app/assignments; the browser one fixes the path.)
  useCanonical(
    id,
    data?.student.public_id,
    "/app/children",
    `/assignments${status ? `?status=${status}` : ""}`,
  );
  if (!data) return gate;
  const { student, assignments, totals } = data;
  const here = `/app/children/${student.public_id ?? id}/assignments`;
  const shown = assignments.filter((a) => !status || a.status === status);
  return (
    <div className="space-y-6">
      <ChildHeader
        id={student.public_id ?? id}
        current="/assignments"
        student={student}
        stats={[
          {
            label: "Total",
            value: totals.total,
            hint: plural(totals.total, "assignment"),
          },
          { label: "Graded", value: totals.graded },
          {
            label: "Submitted",
            value: totals.submitted,
            hint: "awaiting a grade",
          },
          {
            label: "Pending",
            value: totals.pending,
            hint: totals.missed ? `${totals.missed} missed` : "none missed",
          },
        ]}
        aside={
          <ProgressRing
            value={
              totals.total
                ? Math.round((totals.graded / totals.total) * 100)
                : null
            }
            label="Graded"
            size={76}
            color="var(--success)"
          />
        }
      />
      <Panel
        title="Assignments"
        subtitle="Newest first, with grades and teacher feedback."
        action={
          <Segmented
            label="Assignment status"
            items={[
              {
                key: "all",
                href: here,
                on: !status,
                label: "All",
                count: totals.total,
              },
              ...FILTERS.map((f) => ({
                key: f,
                href: `${here}?status=${f}`,
                on: status === f,
                label: f[0].toUpperCase() + f.slice(1),
                count: totals[f],
              })),
            ]}
          />
        }
        flush
      >
        {shown.length ? (
          <ul className="divide-y divide-line">
            {shown.map((a) => (
              <li key={a.id} className="px-5 py-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0 flex-1">
                    <p className="font-medium text-ink">{a.title}</p>
                    <p className="mt-0.5 flex flex-wrap gap-x-3 gap-y-0.5 text-xs text-ink-3">
                      {[
                        a.subject,
                        a.class,
                        a.due_date && `Due ${a.due_date}`,
                        plural(a.max_marks, "mark"),
                        a.submitted_at && `Submitted ${a.submitted_at}`,
                      ]
                        .filter(Boolean)
                        .map((x) => (
                          <span key={String(x)}>{x}</span>
                        ))}
                    </p>
                  </div>
                  <StatusPill tone={TONE[a.status] ?? "neutral"}>
                    {a.status === "graded" ? (
                      `Graded ${a.score}/${a.max_marks}`
                    ) : (
                      <span className="capitalize">{a.status}</span>
                    )}
                  </StatusPill>
                </div>
                {a.feedback && (
                  <p className="mt-2.5 rounded-lg bg-page px-3 py-2 text-sm text-ink-2 ring-1 ring-inset ring-line">
                    “{a.feedback}”
                  </p>
                )}
              </li>
            ))}
          </ul>
        ) : (
          <EmptyState
            icon="📝"
            title={
              assignments.length
                ? `No ${status} assignments`
                : "No assignments yet"
            }
            hint={assignments.length ? "Try another tab." : undefined}
          />
        )}
      </Panel>
    </div>
  );
}
