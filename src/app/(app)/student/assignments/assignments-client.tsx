"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  EmptyState,
  PageHero,
  Panel,
  Segmented,
  StatusPill,
  heroPrimary,
  rowClass,
  rowLinkClass,
} from "@/components/kit";
import type { StudentAssignment } from "@/lib/student-api";
import { RowArrow, plural } from "../parts";
import { usePageData } from "@/components/browser-page";
import {
  ASSIGNMENT_STATUS,
  daysDiff,
  daysMessage,
  groupOf,
  mj,
  type Group,
} from "./status";

/** Legacy's All / Submitted / Pending / Overdue tabs, here in the URL (?tab=). */
const TABS: { key: "all" | Group; label: string }[] = [
  { key: "all", label: "All" },
  { key: "submitted", label: "Submitted" },
  { key: "pending", label: "Pending" },
  { key: "overdue", label: "Overdue" },
];

/** 2026-11-30: loaded in the browser (not in legacy). */
export function StudentAssignmentsClient() {
  const sp = useSearchParams();
  const { data: rows, gate } = usePageData<StudentAssignment[]>(
    "/student/assignments",
    {},
    "your assignments",
  );
  if (gate || !rows) return gate;
  const tab = TABS.find((t) => t.key === sp.get("tab"))?.key ?? "all";
  const count = (g: Group) =>
    rows.filter((a) => groupOf(a.status) === g).length;
  const shown = rows.filter((a) => tab === "all" || groupOf(a.status) === tab);

  return (
    <div className="space-y-6">
      <PageHero
        eyebrow="Homework"
        title="Assignments"
        subtitle="Homework from your class teachers."
        chips={
          count("overdue")
            ? [{ label: `${count("overdue")} overdue`, tone: "danger" }]
            : count("pending")
              ? [{ label: `${count("pending")} to do`, tone: "warning" }]
              : rows.length
                ? [{ label: "All caught up", tone: "success" }]
                : undefined
        }
        stats={
          rows.length
            ? [
                { label: "Total", value: rows.length },
                { label: "Submitted", value: count("submitted") },
                { label: "Pending", value: count("pending") },
                { label: "Overdue", value: count("overdue") },
              ]
            : undefined
        }
      />

      {rows.length ? (
        <>
          <Segmented
            label="Filter assignments"
            items={TABS.map((t) => ({
              key: t.key,
              href:
                t.key === "all"
                  ? "/app/assignments"
                  : `/app/assignments?tab=${t.key}`,
              on: tab === t.key,
              label: t.label,
              count: t.key === "all" ? rows.length : count(t.key),
            }))}
          />
          <Panel
            title={
              tab === "all"
                ? "All assignments"
                : TABS.find((t) => t.key === tab)!.label
            }
            subtitle={plural(shown.length, "assignment")}
            flush
          >
            {shown.length ? (
              <ul className="divide-y divide-line">
                {shown.map((a) => {
                  const s =
                    ASSIGNMENT_STATUS[a.status] ?? ASSIGNMENT_STATUS.pending;
                  const overdue = groupOf(a.status) === "overdue";
                  const submittedAt = a.submission?.submitted_at ?? null;
                  const score = a.submission?.score ?? null;
                  const msg = daysMessage(daysDiff(a.due_date));
                  return (
                    <li key={a.id} className={rowClass}>
                      <div className="min-w-0 flex-1">
                        <Link
                          href={`/app/assignments/${a.slug ?? a.id}`}
                          className={rowLinkClass}
                        >
                          {a.title}
                        </Link>
                        <p className="mt-0.5 text-xs text-ink-2">
                          {[
                            a.subject,
                            a.due_date && `📅 Due ${mj(a.due_date)}`,
                            `⭐ ${plural(a.max_marks, "mark")}`,
                          ]
                            .filter(Boolean)
                            .join(" · ")}
                        </p>
                        {submittedAt ? (
                          <p className="mt-1 text-xs font-medium text-success">
                            ✓ Submitted {mj(submittedAt)}
                          </p>
                        ) : msg ? (
                          <p
                            className={`mt-1 text-xs font-semibold ${overdue ? "text-danger" : "text-primary-dark"}`}
                          >
                            {overdue ? "⚠️" : "⏱"} {msg}
                          </p>
                        ) : null}
                      </div>
                      <StatusPill tone={s.tone}>
                        {a.status === "graded" && score !== null
                          ? `${score}/${a.max_marks}`
                          : s.label}
                      </StatusPill>
                      <RowArrow />
                    </li>
                  );
                })}
              </ul>
            ) : (
              <EmptyState
                icon="🗂️"
                title="Nothing in this tab"
                hint="Try another tab."
              />
            )}
          </Panel>
          <div className="relative flex flex-wrap items-center justify-between gap-3 overflow-hidden rounded-2xl bg-card p-5 shadow-card ring-1 ring-line">
            <div
              aria-hidden
              className="pointer-events-none absolute inset-0 bg-[linear-gradient(120deg,color-mix(in_srgb,var(--primary)_14%,transparent),transparent_60%)]"
            />
            <div className="relative">
              <p className="font-semibold text-ink">
                Need help with your assignments?
              </p>
              <p className="text-sm text-ink-2">
                Use the AI Doubt Solver to get step-by-step help instantly.
              </p>
            </div>
            <Link href="/app/ai-tutor" className={`${heroPrimary} relative`}>
              🤖 Ask AI Doubt Solver →
            </Link>
          </div>
        </>
      ) : (
        <Panel>
          <EmptyState
            icon="📂"
            title="No assignments yet"
            hint="Your teacher hasn't posted any."
          />
        </Panel>
      )}
    </div>
  );
}
