"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { ProgressRing } from "@/components/charts/ProgressRing";
import { EmptyState, Panel, StatusPill, heroPrimary } from "@/components/kit";
import type { parentApi } from "@/lib/parent-api";
import { usePageData, useCanonical } from "@/components/browser-page";
import ParentLoading from "@/app/(app)/parent/loading";
import { ChildHeader, PercentBars, plural } from "../child-header";

type Data = Awaited<ReturnType<typeof parentApi.performance>>;

const RATING = {
  strong: { tone: "success", bar: "bg-success" },
  fair: { tone: "warning", bar: "bg-primary" },
  weak: { tone: "danger", bar: "bg-danger" },
} as const;

const COLOR = {
  strong: "var(--success)",
  fair: "var(--primary-dark)",
  weak: "var(--danger)",
} as const;

const Bar = ({ value, className }: { value: number; className: string }) => (
  <div className="h-1.5 overflow-hidden rounded-full bg-line">
    <div
      className={`h-full rounded-full ${className}`}
      style={{ width: `${Math.max(0, Math.min(100, value))}%` }}
    />
  </div>
);

/** 2026-11-30: loaded in the browser (not in legacy). */
export function ChildPerformanceClient() {
  const { id } = useParams<{ id: string }>();
  const { data: p, gate } = usePageData<Data>(
    `/parent/children/${encodeURIComponent(id)}/performance`,
    undefined,
    "this page",
    <ParentLoading />,
  );
  useCanonical(id, p?.student.public_id, "/app/children", "/performance");
  if (!p) return gate;
  // Legacy "Needs attention": weak subjects first, then fair ones.
  const weak = p.by_subject.filter((s) => s.rating === "weak");
  const fair = p.by_subject.filter((s) => s.rating === "fair");
  const started = p.progress.reduce((n, s) => n + s.started, 0);
  const completed = p.progress.reduce((n, s) => n + s.completed, 0);
  const attempts = p.by_subject.reduce((n, s) => n + s.attempts, 0);
  return (
    <div className="space-y-6">
      <ChildHeader
        id={p.student.public_id ?? id}
        current="/performance"
        student={p.student}
        stats={[
          {
            label: "Test average",
            value: `${p.overall_avg}%`,
            hint: attempts ? plural(attempts, "attempt") : "No tests yet",
          },
          {
            label: "Subjects",
            value: p.by_subject.length,
            hint: "with test scores",
          },
          {
            label: "Lessons done",
            value: `${completed}/${started}`,
            hint: "completed / started",
          },
          {
            label: "Needs attention",
            value: weak.length + fair.length,
            hint: weak.length
              ? `${plural(weak.length, "weak subject")}`
              : "No weak subjects",
          },
        ]}
        aside={
          <ProgressRing
            value={attempts ? p.overall_avg : null}
            label="Overall test average"
            size={76}
          />
        }
      />

      {p.by_subject.length > 0 && (
        <Panel
          title="Average by subject"
          subtitle="Test average per subject, in percent."
        >
          <PercentBars
            label="Test average by subject"
            bars={p.by_subject.map((s) => ({
              key: String(s.subject_id),
              label: s.subject,
              value: s.avg_percent,
              color: COLOR[s.rating],
            }))}
          />
        </Panel>
      )}

      <div className="grid gap-6 [&>*]:min-w-0 lg:grid-cols-3">
        <Panel title="Test scores by subject" flush className="lg:col-span-2">
          {p.by_subject.length ? (
            <ul className="divide-y divide-line">
              {p.by_subject.map((s) => (
                <li key={s.subject_id} className="px-5 py-3.5">
                  <div className="mb-2 flex items-center justify-between gap-3">
                    <span className="min-w-0 truncate font-medium text-ink">
                      {s.icon} {s.subject}
                    </span>
                    <span className="flex shrink-0 items-center gap-3">
                      <span className="text-sm font-semibold tabular-nums text-ink">
                        {s.avg_percent}%
                      </span>
                      <StatusPill tone={RATING[s.rating].tone}>
                        <span className="capitalize">{s.rating}</span>
                      </StatusPill>
                    </span>
                  </div>
                  <Bar value={s.avg_percent} className={RATING[s.rating].bar} />
                  <p className="mt-1.5 text-xs text-ink-3">
                    {plural(s.attempts, "attempt")}
                  </p>
                </li>
              ))}
            </ul>
          ) : (
            <EmptyState
              icon="📝"
              title="No tests taken yet"
              hint="Subject scores appear after the first test."
            />
          )}
        </Panel>

        <Panel title="⚠️ Needs attention" className="h-fit">
          {weak.length || fair.length ? (
            <ul className="space-y-2">
              {[...weak, ...fair].map((s) => (
                <li
                  key={s.subject_id}
                  className={`rounded-xl px-3.5 py-2.5 ring-1 ring-inset ${s.rating === "weak" ? "bg-danger-light ring-danger/20" : "bg-warning-light ring-warning/20"}`}
                >
                  <p className="font-medium text-ink">
                    {s.icon} {s.subject}
                  </p>
                  <p className="text-xs text-ink-2">
                    {s.rating === "weak"
                      ? "Below class average"
                      : "Room to improve"}{" "}
                    · {s.avg_percent}%
                  </p>
                </li>
              ))}
            </ul>
          ) : (
            <p className="rounded-xl bg-success/10 px-3.5 py-3 text-sm text-success ring-1 ring-inset ring-success/20">
              {p.overall_avg > 0
                ? "Great job! No weak areas detected."
                : "No test data available yet."}
            </p>
          )}
          <Link
            href="/app/messages"
            className={`${heroPrimary} mt-4 block text-center`}
          >
            💬 Message Teacher
          </Link>
        </Panel>
      </div>

      <Panel
        title="Lesson progress"
        subtitle="Lessons completed out of those started, per subject."
        flush
      >
        {p.progress.length ? (
          <ul className="grid divide-y divide-line sm:grid-cols-2 sm:divide-y-0 [&>*]:min-w-0">
            {p.progress.map((s) => (
              <li
                key={s.subject}
                className="px-5 py-3.5 sm:border-b sm:border-line"
              >
                <div className="mb-2 flex justify-between gap-3 text-sm">
                  <span className="truncate font-medium text-ink">
                    {s.subject}
                  </span>
                  <span className="shrink-0 tabular-nums text-ink-2">
                    {s.completed}/{s.started} done
                  </span>
                </div>
                <Bar
                  value={s.started ? (s.completed / s.started) * 100 : 0}
                  className={
                    s.completed === s.started ? "bg-success" : "bg-primary"
                  }
                />
              </li>
            ))}
          </ul>
        ) : (
          <EmptyState icon="📖" title="No lessons started yet" />
        )}
      </Panel>
    </div>
  );
}
