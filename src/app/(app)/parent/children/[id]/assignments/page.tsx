import { ProgressRing } from "@/components/charts/ProgressRing";
import { EmptyState, Panel, Segmented, StatusPill } from "@/components/kit";
import { canonical } from "@/lib/canonical";
import { parentApi } from "@/lib/parent-api";
import { ChildHeader, plural } from "../child-header";

const TONE: Record<string, "success" | "warning" | "danger" | "neutral"> = { graded: "success", submitted: "neutral", pending: "warning", missed: "danger" };
const FILTERS = ["graded", "submitted", "pending", "missed"] as const;

export default async function ChildAssignmentsPage({ params, searchParams }: PageProps<"/parent/children/[id]/assignments">) {
  const { id } = await params;
  const sp = (await searchParams).status;
  const status = FILTERS.find((f) => f === sp) ?? "";
  const { student, assignments, totals } = await parentApi.assignments(id);
  canonical(id, student.public_id, "/app/children", `/app/assignments${status ? `?status=${status}` : ""}`);
  const here = `/app/children/${student.public_id ?? id}/assignments`;
  const shown = assignments.filter((a) => !status || a.status === status);
  return (
    <div className="space-y-6">
      <ChildHeader
        id={student.public_id ?? id}
        current="/assignments"
        student={student}
        stats={[
          { label: "Total", value: totals.total, hint: plural(totals.total, "assignment") },
          { label: "Graded", value: totals.graded },
          { label: "Submitted", value: totals.submitted, hint: "awaiting a grade" },
          { label: "Pending", value: totals.pending, hint: totals.missed ? `${totals.missed} missed` : "none missed" },
        ]}
        aside={<ProgressRing value={totals.total ? Math.round((totals.graded / totals.total) * 100) : null} label="Graded" size={76} color="var(--success)" />}
      />
      <Panel
        title="Assignments"
        subtitle="Newest first, with grades and teacher feedback."
        action={
          <Segmented
            label="Assignment status"
            items={[
              { key: "all", href: here, on: !status, label: "All", count: totals.total },
              ...FILTERS.map((f) => ({ key: f, href: `${here}?status=${f}`, on: status === f, label: f[0].toUpperCase() + f.slice(1), count: totals[f] })),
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
                      {[a.subject, a.class, a.due_date && `Due ${a.due_date}`, plural(a.max_marks, "mark"), a.submitted_at && `Submitted ${a.submitted_at}`]
                        .filter(Boolean)
                        .map((x) => <span key={String(x)}>{x}</span>)}
                    </p>
                  </div>
                  <StatusPill tone={TONE[a.status] ?? "neutral"}>
                    {a.status === "graded" ? `Graded ${a.score}/${a.max_marks}` : <span className="capitalize">{a.status}</span>}
                  </StatusPill>
                </div>
                {a.feedback && <p className="mt-2.5 rounded-lg bg-page px-3 py-2 text-sm text-ink-2 ring-1 ring-inset ring-line">“{a.feedback}”</p>}
              </li>
            ))}
          </ul>
        ) : (
          <EmptyState icon="📝" title={assignments.length ? `No ${status} assignments` : "No assignments yet"} hint={assignments.length ? "Try another tab." : undefined} />
        )}
      </Panel>
    </div>
  );
}
