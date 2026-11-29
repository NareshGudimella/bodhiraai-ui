import Link from "next/link";
import { Donut } from "@/components/charts/Donut";
import { ProgressRing } from "@/components/charts/ProgressRing";
import { EmptyState, Panel, StatusPill, heroSecondary } from "@/components/kit";
import { canonical } from "@/lib/canonical";
import { parentApi } from "@/lib/parent-api";
import { ChildHeader, plural } from "../child-header";

const shift = (month: string, by: number) => {
  const [y, m] = month.split("-").map(Number);
  const d = new Date(Date.UTC(y, m - 1 + by, 1));
  return d.toISOString().slice(0, 7);
};

const TONE: Record<string, "success" | "warning" | "danger" | "neutral"> = { present: "success", late: "warning", absent: "danger" };

export default async function ChildAttendancePage({ params, searchParams }: PageProps<"/parent/children/[id]/attendance">) {
  const { id } = await params;
  const month = (await searchParams).month;
  const a = await parentApi.attendance(id, typeof month === "string" ? month : undefined);
  canonical(id, a.student.public_id, "/app/children", `/attendance${typeof month === "string" ? `?month=${encodeURIComponent(month)}` : ""}`);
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
        aside={<ProgressRing value={t.total ? t.percent : null} label={`Attendance, ${a.month_label}`} size={76} color="var(--success)" />}
      />
      <div className="flex items-center justify-between gap-2">
        <Link href={`?month=${shift(a.month, -1)}`} className={heroSecondary}>← Previous</Link>
        <h2 className="text-base font-semibold text-ink">{a.month_label}</h2>
        <Link href={`?month=${shift(a.month, 1)}`} className={heroSecondary}>Next →</Link>
      </div>
      {a.records.length ? (
        <div className="grid gap-6 [&>*]:min-w-0 lg:grid-cols-[minmax(0,1fr)_20rem]">
          <Panel title="Daily record" subtitle={`${plural(a.records.length, "day")} recorded in ${a.month_label}`} flush>
            <ul className="divide-y divide-line">
              {a.records.map((r) => (
                <li key={r.date} className="flex items-center justify-between gap-3 px-5 py-3 text-sm">
                  <span className="text-ink">{r.date_label}</span>
                  <span className="flex min-w-0 items-center gap-3">
                    {r.remarks && <span className="truncate text-xs text-ink-3">{r.remarks}</span>}
                    <StatusPill tone={TONE[r.status] ?? "neutral"}><span className="capitalize">{r.status}</span></StatusPill>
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
          <EmptyState icon="📅" title={`No attendance recorded for ${a.month_label}`} hint="Try another month with the arrows above." />
        </Panel>
      )}
    </div>
  );
}
