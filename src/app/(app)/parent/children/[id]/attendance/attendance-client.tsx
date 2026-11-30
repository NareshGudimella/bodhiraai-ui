"use client";

import Link from "next/link";
import { useParams, useSearchParams } from "next/navigation";
import { Donut } from "@/components/charts/Donut";
import { ProgressRing } from "@/components/charts/ProgressRing";
import { EmptyState, Panel, StatusPill, heroSecondary } from "@/components/kit";
import type { parentApi } from "@/lib/parent-api";
import { usePageData, useCanonical } from "@/components/browser-page";
import ParentLoading from "@/app/(app)/parent/loading";
import { ChildHeader, plural } from "../child-header";

type Data = Awaited<ReturnType<typeof parentApi.attendance>>;

const shift = (month: string, by: number) => {
  const [y, m] = month.split("-").map(Number);
  const d = new Date(Date.UTC(y, m - 1 + by, 1));
  return d.toISOString().slice(0, 7);
};

const TONE: Record<string, "success" | "warning" | "danger" | "neutral"> = {
  present: "success",
  late: "warning",
  absent: "danger",
};

/** 2026-11-30: loaded in the browser (not in legacy). */
export function ChildAttendanceClient() {
  const { id } = useParams<{ id: string }>();
  const month = useSearchParams().get("month") ?? undefined;
  const { data: a, gate } = usePageData<Data>(
    `/parent/children/${encodeURIComponent(id)}/attendance`,
    { month },
    "this page",
    <ParentLoading />,
  );
  useCanonical(
    id,
    a?.student.public_id,
    "/app/children",
    `/attendance${month ? `?month=${encodeURIComponent(month)}` : ""}`,
  );
  if (!a) return gate;
  const t = a.totals;
  const days = (n: number) => plural(n, "day");
  return (
    <div className="space-y-6">
      <ChildHeader
        id={a.student.public_id ?? id}
        current="/attendance"
        student={a.student}
        stats={[
          { label: "Present", value: t.present, hint: days(t.present) },
          { label: "Absent", value: t.absent, hint: days(t.absent) },
          { label: "Late", value: t.late, hint: days(t.late) },
          { label: "Excused", value: t.excused, hint: days(t.excused) },
        ]}
        aside={
          <ProgressRing
            value={t.total ? t.percent : null}
            label={`Attendance, ${a.month_label}`}
            size={76}
            color="var(--success)"
          />
        }
      />
      <div className="flex items-center justify-between gap-2">
        <Link href={`?month=${shift(a.month, -1)}`} className={heroSecondary}>
          ← Previous
        </Link>
        <h2 className="text-base font-semibold text-ink">{a.month_label}</h2>
        <Link href={`?month=${shift(a.month, 1)}`} className={heroSecondary}>
          Next →
        </Link>
      </div>
      {a.records.length ? (
        <div className="grid gap-6 [&>*]:min-w-0 lg:grid-cols-[minmax(0,1fr)_20rem]">
          <Panel
            title="Daily record"
            subtitle={`${plural(a.records.length, "day")} recorded in ${a.month_label}`}
            flush
          >
            <ul className="divide-y divide-line">
              {a.records.map((r) => (
                <li
                  key={r.date}
                  className="flex items-center justify-between gap-3 px-5 py-3 text-sm"
                >
                  <span className="text-ink">{r.date_label}</span>
                  <span className="flex min-w-0 items-center gap-3">
                    {r.remarks && (
                      <span className="truncate text-xs text-ink-3">
                        {r.remarks}
                      </span>
                    )}
                    <StatusPill tone={TONE[r.status] ?? "neutral"}>
                      <span className="capitalize">{r.status}</span>
                    </StatusPill>
                  </span>
                </li>
              ))}
            </ul>
          </Panel>
          <Panel title="Month at a glance" className="h-fit">
            <Donut
              label={`Attendance in ${a.month_label}`}
              centerLabel="Days"
              slices={[
                { label: "Present", value: t.present, color: "var(--success)" },
                { label: "Late", value: t.late, color: "var(--warning)" },
                { label: "Absent", value: t.absent, color: "var(--danger)" },
                { label: "Excused", value: t.excused, color: "var(--text-3)" },
              ]}
            />
          </Panel>
        </div>
      ) : (
        <Panel>
          <EmptyState
            icon="📅"
            title={`No attendance recorded for ${a.month_label}`}
            hint="Try another month with the arrows above."
          />
        </Panel>
      )}
    </div>
  );
}
