import Link from "next/link";
import { ProgressRing } from "@/components/charts/ProgressRing";
import { CHART_COLORS } from "@/components/charts/scale";
import { Chips, EmptyState, PageHero, Panel, heroPrimary, heroSecondary } from "@/components/kit";
import { startChat } from "@/lib/inbox-actions";
import { parentApi } from "@/lib/parent-api";
import { ChildAvatar } from "./child-avatar";
import { plural } from "./children/[id]/child-header";

const ALERT_ICON: Record<string, string> = { attendance: "📅", performance: "📉", assignment: "📝" };
/** Legacy home view: each alert type links to the matching child page. */
const ALERT_LINK: Record<string, { path: string; label: string }> = {
  assignment: { path: "/assignments", label: "View Assignment" },
  attendance: { path: "/attendance", label: "View Attendance" },
  performance: { path: "/performance", label: "View Performance" },
};

const avg = (xs: number[]) => (xs.length ? Math.round(xs.reduce((a, b) => a + b, 0) / xs.length) : 0);

export default async function ParentHome() {
  const { parent, children, alerts } = await parentApi.home();
  // `child_id` is not in legacy; fall back to the child's name for older APIs.
  const childIdFor = (a: (typeof alerts)[number]) => {
    const kid = a.child_id === undefined ? children.find((c) => c.name === a.child) : undefined;
    return a.child_public_id ?? a.child_id ?? kid?.public_id ?? kid?.id;
  };
  const pending = children.reduce((n, c) => n + c.stats.pending_assignments, 0);
  return (
    <div className="space-y-6">
      <PageHero
        eyebrow="Parent dashboard"
        title={`Hello, ${parent.name.split(" ")[0]}`}
        subtitle="How your children are doing."
        actions={<Link href="/messages" className={heroSecondary}>💬 Messages</Link>}
        stats={[
          { label: "Children", value: children.length, hint: children.length ? "linked to your account" : "none linked yet" },
          { label: "Attendance", value: children.length ? `${avg(children.map((c) => c.stats.attendance_percent))}%` : "—", hint: children.length > 1 ? "average across children" : undefined },
          { label: "Quiz average", value: children.length ? `${avg(children.map((c) => c.stats.avg_quiz_percent))}%` : "—", hint: children.length > 1 ? "average across children" : undefined },
          { label: "Pending work", value: pending, hint: pending ? plural(pending, "assignment") + " to submit" : "All caught up" },
        ]}
      />

      {alerts.length > 0 && (
        <Panel title="Needs attention" subtitle={plural(alerts.length, "alert")} flush>
          <ul className="divide-y divide-line">
            {alerts.map((a, i) => {
              const id = childIdFor(a);
              const link = ALERT_LINK[a.type];
              return (
                <li key={i} className="flex flex-wrap items-center gap-3 px-5 py-3 text-sm">
                  <span aria-hidden className="grid size-9 shrink-0 place-items-center rounded-lg bg-danger-light ring-1 ring-inset ring-danger/20">{ALERT_ICON[a.type] ?? "⚠️"}</span>
                  <span className="min-w-0 flex-1 basis-48 text-ink-2"><strong className="font-semibold text-ink">{a.child}:</strong> {a.message}</span>
                  {id !== undefined && (
                    <Link href={`/children/${id}${link?.path ?? ""}`} className={`${heroSecondary} shrink-0 py-1.5 text-xs`}>
                      {link?.label ?? "View"} →
                    </Link>
                  )}
                </li>
              );
            })}
          </ul>
        </Panel>
      )}

      <section aria-labelledby="children-title">
        <h2 id="children-title" className="mb-3 text-base font-semibold text-ink">Children</h2>
        {children.length ? (
          <ul className="grid gap-4 [&>*]:min-w-0 md:grid-cols-2">
            {children.map((c, i) => {
              const href = `/children/${c.public_id ?? c.id}`;
              const tint = CHART_COLORS[i % 4];
              const s = c.stats;
              return (
                <li key={c.id} className="relative overflow-hidden rounded-2xl bg-card shadow-card ring-1 ring-line">
                  <div aria-hidden className="pointer-events-none absolute inset-0" style={{ background: `linear-gradient(135deg, color-mix(in srgb, ${tint} 14%, transparent) 0%, transparent 60%)` }} />
                  <div className="relative p-5">
                    <div className="flex items-start gap-4">
                      <ChildAvatar name={c.name} avatar={c.avatar} size="size-14" className="rounded-2xl text-xl" />
                      <div className="min-w-0 flex-1">
                        <Link href={href} className="text-lg font-semibold tracking-tight text-ink hover:underline">{c.name}</Link>
                        <div className="mt-1.5">
                          <Chips
                            items={[
                              ...(c.grade ? [{ label: `Grade ${c.grade}`, tone: "brand" as const }] : []),
                              ...(c.school ? [{ label: c.school, tone: "outline" as const }] : []),
                              ...(c.relation ? [{ label: `You: ${c.relation.charAt(0).toUpperCase()}${c.relation.slice(1)}` }] : []),
                            ]}
                          />
                        </div>
                      </div>
                    </div>
                    <div className="mt-5 grid grid-cols-2 items-center gap-4 sm:grid-cols-[auto_auto_minmax(0,1fr)]">
                      <ProgressRing value={s.attendance_total ? s.attendance_percent : null} label="Attendance" size={80} color="var(--success)" />
                      <ProgressRing value={s.quizzes_attempted ? s.avg_quiz_percent : null} label="Quiz avg" size={80} color={tint} />
                      <dl className="col-span-2 grid grid-cols-2 gap-2 sm:col-span-1">
                        <div className="rounded-xl bg-card/80 px-3 py-2 ring-1 ring-line">
                          <dt className="text-[11px] font-medium text-ink-3">Lessons completed</dt>
                          <dd className="text-xl font-semibold tabular-nums text-ink">{s.lessons_completed}</dd>
                        </div>
                        <div className={`rounded-xl px-3 py-2 ring-1 ${s.pending_assignments ? "bg-warning-light ring-warning/25" : "bg-card/80 ring-line"}`}>
                          <dt className="text-[11px] font-medium text-ink-3">Pending</dt>
                          <dd className={`text-xl font-semibold tabular-nums ${s.pending_assignments ? "text-warning" : "text-ink"}`}>{s.pending_assignments}</dd>
                        </div>
                      </dl>
                    </div>
                    <div className="mt-5 flex flex-wrap gap-2 border-t border-line pt-4">
                      <Link href={href} className={heroPrimary}>Overview</Link>
                      <Link href={`${href}/performance`} className={heroSecondary}>Performance</Link>
                      <form action={startChat.bind(null, "with-teacher", c.id)}>
                        <button className={heroSecondary}>💬 Chat</button>
                      </form>
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        ) : (
          <Panel>
            <EmptyState icon="👨‍👩‍👧" title="No children linked yet" hint="No children are linked to your account yet. Contact the school." />
          </Panel>
        )}
      </section>
    </div>
  );
}
