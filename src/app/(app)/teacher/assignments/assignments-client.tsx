"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  EmptyState,
  PageHero,
  Panel,
  Segmented,
  heroPrimary,
  rowClass,
  rowLinkClass,
} from "@/components/kit";
import {
  LoadFailed,
  PageSkeleton,
  usePaywallOn402,
} from "@/components/browser-page";
import type { AssignmentRow } from "@/lib/teacher-api";
import { useBrowserData } from "@/lib/use-browser-data";
import { RowArrow, dueState, dueText, plural } from "../parts";

const TABS = [
  ["", "All"],
  ["open", "Open"],
  ["past", "Past due"],
] as const;

/** `?status=open|past` filters the loaded list (not in legacy). 2026-11-30: loaded in the browser. */
export function AssignmentsClient() {
  const sp = useSearchParams();
  const {
    data: rows,
    error,
    loading,
    reload,
  } = useBrowserData<AssignmentRow[]>("/teacher/assignments");
  usePaywallOn402(error);
  if (loading) return <PageSkeleton label="Loading assignments" />;
  if (error || !rows)
    return (
      <LoadFailed
        error={error}
        what="assignments"
        icon="📝"
        reload={() => void reload()}
      />
    );
  const q = sp.get("status");
  const status = q === "open" || q === "past" ? q : "";
  const withState = rows.map((a) => ({
    a,
    st: dueState(a.due_date, a.is_published),
  }));
  const count = (k: string) =>
    withState.filter((x) => !k || x.st.key === k).length;
  const shown = withState.filter((x) => !status || x.st.key === status);
  const submissions = rows.reduce((n, a) => n + a.submissions_count, 0);
  const noSubs = rows.filter((a) => a.submissions_count === 0).length;

  return (
    <div className="space-y-6">
      <PageHero
        eyebrow="Teaching"
        title="Assignments"
        subtitle="Work you set for your classes, with what has been handed in."
        actions={
          <Link href="/app/assignments/new" className={heroPrimary}>
            + New assignment
          </Link>
        }
        stats={[
          {
            label: "Assignments",
            value: rows.length,
            hint: `${count("open")} open · ${count("past")} past due`,
          },
          {
            label: "Open",
            value: count("open"),
            hint: "accepting submissions",
          },
          {
            label: "Submissions",
            value: submissions,
            hint: rows.length
              ? `≈ ${(submissions / rows.length).toFixed(1)} per assignment`
              : "none yet",
          },
          {
            label: "Without submissions",
            value: noSubs,
            hint: noSubs
              ? "nothing handed in yet"
              : "every assignment has work",
          },
        ]}
      />

      <Panel
        title="All assignments"
        subtitle="Newest first. Open one to review and grade submissions."
        action={
          <Segmented
            label="Assignment status"
            items={TABS.map(([k, label]) => ({
              key: k || "all",
              href: k ? `?status=${k}` : "/app/assignments",
              on: status === k,
              label,
              count: count(k),
            }))}
          />
        }
        flush
      >
        {shown.length ? (
          <ul className="divide-y divide-line">
            {shown.map(({ a, st }) => (
              <li key={a.id} className={rowClass}>
                <span
                  aria-hidden
                  className="grid size-10 shrink-0 place-items-center rounded-xl bg-primary-light text-lg ring-1 ring-line"
                >
                  📝
                </span>
                <div className="min-w-0 flex-1">
                  <Link
                    href={`/app/assignments/${a.slug ?? a.id}`}
                    className={rowLinkClass}
                  >
                    {a.title}
                  </Link>
                  <p className="mt-0.5 truncate text-xs text-ink-3">
                    {[a.class, a.subject].filter(Boolean).join(" · ") ||
                      "No class"}
                  </p>
                  <p className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-ink-2">
                    <span>Due {dueText(a.due_date)}</span>
                    <span>{plural(a.max_marks, "mark")}</span>
                    <span
                      className={
                        a.submissions_count ? "" : "font-medium text-warning"
                      }
                    >
                      {a.submissions_count
                        ? plural(a.submissions_count, "submission")
                        : "No submissions yet"}
                    </span>
                  </p>
                </div>
                {st.pill}
                <RowArrow />
              </li>
            ))}
          </ul>
        ) : (
          <EmptyState
            icon="📝"
            title={
              rows.length
                ? `No ${status === "open" ? "open" : "past-due"} assignments`
                : "No assignments yet"
            }
            hint={
              rows.length
                ? "Try another tab."
                : "Create one and the class is notified."
            }
            action={
              !rows.length && (
                <Link href="/app/assignments/new" className={heroPrimary}>
                  + New assignment
                </Link>
              )
            }
          />
        )}
      </Panel>
    </div>
  );
}
