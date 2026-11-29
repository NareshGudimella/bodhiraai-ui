import Link from "next/link";
import { Donut } from "@/components/charts/Donut";
import { ProgressRing } from "@/components/charts/ProgressRing";
import { CHART_COLORS } from "@/components/charts/scale";
import { EmptyState, PageHero, Panel, StatusPill, heroPrimary, heroSecondary, rowLinkClass } from "@/components/kit";
import { adminApi } from "@/lib/admin-api";
import { ICONS, Icon, RowArrow, plural, rowCenter } from "./admin-kit";

const [GOLD, BLUE, GREEN] = CHART_COLORS;

/** Legacy admin/home.blade.php: stat cards link to their lists, plus Quick Actions. Layout: dashboard kit (not in legacy). */
const QUICK = [
  { href: "/users/new", icon: "🧑‍💼", title: "Add User", sub: "Add student, teacher or parent" },
  { href: "/classes", icon: "🏫", title: "Add Class", sub: "Create a new class or section" },
  { href: "/subjects", icon: "📚", title: "Manage Subjects", sub: "Create and manage subjects" },
  { href: "/analytics", icon: "📊", title: "View Analytics", sub: "Track performance and trends" },
];

const statLink = (href: string, value: number) => (
  <Link href={href} className="rounded hover:underline">{value.toLocaleString("en-IN")}</Link>
);
const scoreTone = (p: number) => (p >= 75 ? "success" : p >= 40 ? "neutral" : "warning");

export default async function AdminHome() {
  const { admin, stats, recent_signups, recent_attempts } = await adminApi.home();
  const people = stats.students + stats.teachers + stats.parents;
  const perTeacher = stats.teachers ? Math.round(stats.students / stats.teachers) : null;
  const avgScore = recent_attempts.length ? Math.round(recent_attempts.reduce((n, a) => n + a.percent, 0) / recent_attempts.length) : null;

  return (
    <div className="space-y-6">
      <PageHero
        eyebrow="Institution overview"
        title={admin.school ?? "Your school"}
        subtitle={`Welcome back, ${admin.name}. People, classes and learning at a glance.`}
        icon="🏫"
        chips={admin.school_code ? [{ label: `School code ${admin.school_code}`, tone: "brand" }] : undefined}
        actions={
          <>
            <Link href="/analytics" className={heroSecondary}>View analytics →</Link>
            <Link href="/users/new" className={heroPrimary}>+ Add user</Link>
          </>
        }
        stats={[
          { label: "Students", value: statLink("/users?role=student", stats.students), hint: perTeacher !== null ? `≈ ${perTeacher} per teacher` : "no teachers yet" },
          { label: "Teachers", value: statLink("/users?role=teacher", stats.teachers), hint: "View all →" },
          { label: "Parents", value: statLink("/users?role=parent", stats.parents), hint: "View all →" },
          { label: "Classes", value: statLink("/classes", stats.classes), hint: plural(stats.subjects, "subject") },
        ]}
      />

      <div className="grid gap-6 [&>*]:min-w-0 lg:grid-cols-3">
        <Panel title="People" subtitle={`${plural(people, "account")} in your institution`}>
          {people ? (
            <Donut label="People by role" centerLabel="people" slices={[
              { label: "Students", value: stats.students, color: GOLD },
              { label: "Teachers", value: stats.teachers, color: BLUE },
              { label: "Parents", value: stats.parents, color: GREEN },
            ]} />
          ) : <EmptyState icon="👥" title="No people yet" hint="Add students, teachers and parents to see the mix here." />}
        </Panel>

        <Panel title="Today" subtitle="Attendance and coursework">
          <div className="grid grid-cols-2 gap-4">
            <ProgressRing value={stats.attendance_percent} label="Present today" caption="of marked students" color={GREEN} />
            <ProgressRing value={avgScore} label="Recent quiz average" caption={recent_attempts.length ? `last ${plural(recent_attempts.length, "attempt")}` : "no attempts yet"} color={BLUE} />
          </div>
          <dl className="mt-5 grid grid-cols-2 gap-3 border-t border-line pt-4 text-sm">
            <Link href="/subjects" className="rounded-xl bg-page px-3 py-2.5 ring-1 ring-line transition hover:ring-primary">
              <dt className="text-xs text-ink-3">Subjects</dt>
              <dd className="text-xl font-semibold tabular-nums text-ink">{stats.subjects}</dd>
            </Link>
            <div className="rounded-xl bg-page px-3 py-2.5 ring-1 ring-line">
              <dt className="text-xs text-ink-3">Assignments</dt>
              <dd className="text-xl font-semibold tabular-nums text-ink">{stats.active_assignments} <span className="text-xs font-normal text-ink-3">published</span></dd>
            </div>
          </dl>
        </Panel>

        <Panel title="Quick actions" subtitle="Common jobs" flush>
          <ul className="divide-y divide-line">
            {QUICK.map((q) => (
              <li key={q.title} className={rowCenter}>
                <span aria-hidden className="grid size-9 shrink-0 place-items-center rounded-lg bg-primary-light text-lg ring-1 ring-line">{q.icon}</span>
                <span className="min-w-0 flex-1">
                  <Link href={q.href} className={`${rowLinkClass} block text-sm`}>{q.title}</Link>
                  <span className="block truncate text-xs text-ink-3">{q.sub}</span>
                </span>
                <Icon d={ICONS.arrow} className="size-4 text-ink-3 transition group-hover:translate-x-0.5 group-hover:text-ink" />
              </li>
            ))}
          </ul>
        </Panel>
      </div>

      <div className="grid gap-6 [&>*]:min-w-0 lg:grid-cols-2">
        <Panel
          title="Recent sign-ups"
          subtitle="Newest accounts first"
          flush
          action={<Link href="/users" className="text-xs font-semibold text-brand hover:underline">All users →</Link>}
        >
          {recent_signups.length ? (
            <ul className="divide-y divide-line">
              {recent_signups.map((u) => (
                <li key={u.id} className={rowCenter}>
                  <span aria-hidden className="grid size-9 shrink-0 place-items-center rounded-full bg-brand text-sm font-bold text-on-brand">{u.name.trim().charAt(0).toUpperCase() || "?"}</span>
                  <span className="min-w-0 flex-1">
                    <Link href={`/users/${u.public_id ?? u.id}`} className={`${rowLinkClass} block truncate text-sm`}>{u.name}</Link>
                    <span className="block text-xs text-ink-3">{u.role_label ?? "User"}</span>
                  </span>
                  <span className="shrink-0 text-xs text-ink-3">{u.created_at}</span>
                  <RowArrow />
                </li>
              ))}
            </ul>
          ) : <EmptyState icon="🧑‍🎓" title="No users yet" action={<Link href="/users/new" className={heroPrimary}>+ Add user</Link>} />}
        </Panel>

        <Panel title="Recent quiz results" subtitle="Latest submitted attempts" flush>
          {recent_attempts.length ? (
            <ul className="divide-y divide-line">
              {recent_attempts.map((a, i) => (
                <li key={i} className="flex items-center gap-4 px-5 py-3">
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-medium text-ink">{a.student}</span>
                    <span className="block truncate text-xs text-ink-3">{a.quiz} · {a.submitted_at}</span>
                    <span aria-hidden className="mt-1.5 block h-1 w-full max-w-48 overflow-hidden rounded-full bg-line/70">
                      <span className="block h-full rounded-full bg-primary-dark" style={{ width: `${Math.max(2, a.percent)}%` }} />
                    </span>
                  </span>
                  <StatusPill tone={scoreTone(a.percent)}>{a.percent}%</StatusPill>
                </li>
              ))}
            </ul>
          ) : <EmptyState icon="📝" title="No quiz attempts yet" hint="Results show here as students submit quizzes." />}
        </Panel>
      </div>
    </div>
  );
}
