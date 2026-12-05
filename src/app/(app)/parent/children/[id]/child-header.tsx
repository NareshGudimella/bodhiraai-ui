import type { ReactNode } from "react";
import Link from "next/link";
import { PageHero, Segmented, Trail, heroSecondary, type HeroStat } from "@/components/kit";
import { ChildAvatar } from "../../child-avatar";

const TABS = [
  { label: "Overview", path: "" },
  // not in legacy (2026-11-29): learning progress, and the class and its teachers.
  { label: "Progress", path: "/progress" },
  { label: "Attendance", path: "/attendance" },
  { label: "Performance", path: "/performance" },
  { label: "Assignments", path: "/assignments" },
  { label: "Class & teachers", path: "/class" },
  // not in legacy (2026-12-05): study notes.
  { label: "Notes", path: "/notes" },
];

export const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

/** Trail, hero and section tabs for one child; `current` is the active tab's path suffix. */
export function ChildHeader({ id, current, student, school, stats, aside, actions }: {
  id: string;
  current: string;
  student: { name: string; grade: string | null; avatar: string | null };
  school?: string | null;
  stats?: HeroStat[];
  aside?: ReactNode;
  actions?: ReactNode;
}) {
  const tab = TABS.find((t) => t.path === current)!;
  const base = `/app/children/${id}`;
  return (
    <div className="space-y-4">
      <Trail items={[{ href: "/app/dashboard", label: "Dashboard" }, { href: base, label: student.name }, ...(current ? [{ label: tab.label }] : [])]} />
      <PageHero
        eyebrow="Your child"
        title={student.name}
        icon={<ChildAvatar name={student.name} avatar={student.avatar} size="size-full" className="rounded-2xl text-3xl" />}
        chips={[
          ...(student.grade ? [{ label: `Grade ${student.grade}`, tone: "brand" as const }] : []),
          ...(school ? [{ label: school, tone: "outline" as const }] : []),
        ]}
        actions={
          <>
            {actions}
            {/* not in legacy (2026-11-29): the report card and the teachers, from every tab. */}
            <Link href="/app/messages" className={heroSecondary}>💬 Message a teacher</Link>
            <a href={`${base}/report`} className={heroSecondary}>⬇ Report card</a>
          </>
        }
        stats={stats}
        aside={aside}
      />
      <Segmented label="Child sections" items={TABS.map((t) => ({ key: t.path || "overview", href: `${base}${t.path}`, on: t.path === current, label: t.label }))} />
    </div>
  );
}

/**
 * Vertical 0–100% bars for scores (charts/BarChart rounds its axis up to 200 for 100%).
 * shortcut: local to the parent pages; move into components/charts if BarChart gains a fixed `max`.
 */
export function PercentBars({ label, bars }: { label: string; bars: { key: string; label: string; value: number; color?: string }[] }) {
  return (
    <figure aria-label={`${label}. ${bars.map((b) => `${b.label}: ${b.value}%`).join(", ")}`}>
      <div aria-hidden className="relative flex h-44 items-end gap-3 border-b border-line bg-[repeating-linear-gradient(to_top,transparent_0,transparent_calc(25%-1px),var(--color-line)_calc(25%-1px),var(--color-line)_25%)] px-2">
        {bars.map((b) => (
          <div key={b.key} title={`${b.label}: ${b.value}%`} className="relative flex h-full min-w-0 flex-1 flex-col justify-end">
            <span className="mb-1 text-center text-[11px] font-semibold tabular-nums text-ink-2">{b.value}%</span>
            <div className="mx-auto w-full max-w-10 rounded-t-md" style={{ height: `${Math.max(2, Math.min(100, b.value))}%`, background: b.color ?? "var(--primary-dark)" }} />
          </div>
        ))}
      </div>
      <div aria-hidden className="mt-1.5 flex gap-3 px-2">
        {bars.map((b) => (
          <span key={b.key} className="min-w-0 flex-1 truncate text-center text-[11px] text-ink-3">{b.label}</span>
        ))}
      </div>
    </figure>
  );
}
