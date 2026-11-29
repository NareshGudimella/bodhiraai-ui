import Link from "next/link";
import type { ReactNode } from "react";
import { Avatar } from "@/components/avatar";
import { AreaChart } from "@/components/charts/AreaChart";
import { Donut } from "@/components/charts/Donut";
import { ProgressRing } from "@/components/charts/ProgressRing";
import { CHART_COLORS } from "@/components/charts/scale";
import { EmptyState, Panel, StatusPill } from "@/components/kit";
import { UiIcon } from "@/components/ui-icon";
import type { ParentInsights, StudentInsights, TeacherInsights } from "@/lib/admin-api";
import { Meter, plural } from "../admin-kit";

/**
 * not in legacy (2026-11-29): the profile page's summary for students, teachers and
 * parents. Each view gives the hero stats, a main column and a side column, so all
 * three roles get the same layout and depth.
 */
export type RoleView = { stats: { label: string; value: ReactNode; hint?: string }[]; main: ReactNode; side: ReactNode };

const [GOLD, BLUE, GREEN, PLUM, GREY] = CHART_COLORS;
const DAY = 86_400_000;
const shortDay = (iso: string) => new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short", timeZone: "UTC" }).format(new Date(`${iso}T00:00:00Z`));
/** "Today", "3 days ago", "12 Mar 2026". Module-level so render stays pure. */
export function since(iso: string | null | undefined): string | null {
  if (!iso) return null;
  const days = Math.floor((Date.now() - new Date(iso).getTime()) / DAY);
  if (days < 1) return "Today";
  if (days === 1) return "Yesterday";
  if (days < 30) return `${days} days ago`;
  return new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Kolkata" }).format(new Date(iso));
}
const pctText = (v: number | null | undefined) => (v === null || v === undefined ? "–" : `${v}%`);
const scoreTone = (p: number) => (p >= 75 ? "success" : p >= 50 ? "warning" : "danger") as "success" | "warning" | "danger";
const hours = (min: number) => (min >= 60 ? `${Math.floor(min / 60)} h ${min % 60} min` : `${min} min`);

function Activity({ title, subtitle, days, series }: { title: string; subtitle: string; days: { date: string }[]; series: { key: string; label: string; color: string; values: number[] }[] }) {
  return (
    <Panel title={title} subtitle={subtitle}>
      <AreaChart label={title} labels={days.map((d) => shortDay(d.date))} series={series} height={220} />
    </Panel>
  );
}

function Attempts({ title, rows, who }: { title: string; rows: { id: number; quiz: string; percent: number; passed: boolean; submitted_at: string | null; sub?: string | null }[]; who: string }) {
  return (
    <Panel title={title} subtitle="Latest submitted tests" flush>
      {rows.length ? (
        <ul className="divide-y divide-line">
          {rows.map((a) => (
            <li key={a.id} className="flex items-center gap-3 px-5 py-3">
              <span aria-hidden className="grid size-9 shrink-0 place-items-center rounded-lg bg-page text-ink-2 ring-1 ring-line"><UiIcon icon="❓" className="size-4" /></span>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium text-ink">{a.quiz}</p>
                <p className="truncate text-xs text-ink-3">{[a.sub, since(a.submitted_at)].filter(Boolean).join(" · ")}</p>
              </div>
              <span className="hidden text-xs text-ink-3 sm:inline">{a.passed ? "Passed" : "Not passed"}</span>
              <StatusPill tone={scoreTone(a.percent)}>{a.percent}%</StatusPill>
            </li>
          ))}
        </ul>
      ) : <EmptyState icon="❓" title="No test results yet" hint={`Tests ${who} submit show up here.`} />}
    </Panel>
  );
}

function Facts({ rows }: { rows: [string, ReactNode, boolean?][] }) {
  return (
    <dl className="divide-y divide-line text-sm">
      {rows.map(([k, v, warn]) => (
        <div key={k} className="flex items-baseline justify-between gap-3 py-2 first:pt-0 last:pb-0">
          <dt className="text-ink-2">{k}</dt>
          <dd className={`font-medium tabular-nums ${warn ? "text-warning" : "text-ink"}`}>{v}</dd>
        </div>
      ))}
    </dl>
  );
}

/**
 * `audience` (not in legacy, 2026-11-29): "admin" links to admin pages; "self" (the student) and
 * "parent" don't, and are worded for who reads them.
 */
export function studentView(s: StudentInsights, audience: "admin" | "self" | "parent" = "admin"): RoleView {
  const self = audience !== "admin";
  const who = audience === "self" ? "you" : audience === "parent" ? "your child" : "they";
  const att = s.attendance_30d;
  const asg = s.assignments;
  return {
    stats: [
      { label: "Test average", value: pctText(s.quizzes.avg_percent), hint: s.quizzes.attempts ? `${plural(s.quizzes.attempts, "attempt")} · best ${pctText(s.quizzes.best_percent)}` : "no tests yet" },
      { label: "Lessons completed", value: s.lessons.completed, hint: `${hours(s.lessons.watch_minutes)} watched` },
      { label: "Attendance (30 days)", value: pctText(att.percent), hint: att.marked ? `${att.absent} absent of ${att.marked}` : "not marked yet" },
      { label: "Assignments", value: `${asg.submitted}/${asg.assigned}`, hint: asg.missing ? `${asg.missing} missing` : "handed in" },
    ],
    main: (
      <>
        <Activity
          title="Learning activity"
          subtitle="Last 30 days"
          days={s.activity_30d}
          series={[
            { key: "lessons", label: "Lessons completed", color: GOLD, values: s.activity_30d.map((d) => d.lessons) },
            { key: "quizzes", label: "Tests submitted", color: BLUE, values: s.activity_30d.map((d) => d.quizzes) },
          ]}
        />
        <div className="grid gap-6 [&>*]:min-w-0 2xl:grid-cols-2">
          <Attempts title="Test results" rows={s.recent_attempts.map((a) => ({ ...a, sub: a.subject }))} who={who} />
          <Panel title="Recent lessons" subtitle={`${s.lessons.completed} completed · ${s.lessons.in_progress} in progress`} flush>
            {s.recent_lessons.length ? (
              <ul className="divide-y divide-line">
                {s.recent_lessons.map((l) => (
                  <li key={l.id} className="flex items-center gap-3 px-5 py-3">
                    <span aria-hidden className="grid size-9 shrink-0 place-items-center rounded-lg bg-page text-ink-2 ring-1 ring-line"><UiIcon icon={l.status === "completed" ? "✅" : "🎬"} className="size-4" /></span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium text-ink">{l.title}</p>
                      <p className="text-xs text-ink-3">{since(l.at) ?? "–"}</p>
                    </div>
                    {l.status === "completed" ? <StatusPill tone="success">Done</StatusPill> : <span className="text-xs tabular-nums text-ink-3">{l.progress ?? 0}%</span>}
                  </li>
                ))}
              </ul>
            ) : <EmptyState icon="🎬" title="No lessons started" hint={`Lessons ${who} open${who === "your child" ? "s" : ""} show up here.`} />}
          </Panel>
        </div>
      </>
    ),
    side: (
      <>
        <Panel title="Classes" subtitle={s.classes.length ? plural(s.classes.length, "class", "classes") : undefined} flush>
          {s.classes.length ? (
            <ul className="divide-y divide-line">
              {s.classes.map((c) => (
                <li key={c.id} className="px-5 py-3">
                  {self ? <p className="text-sm font-medium text-ink">{c.label}</p> : <Link href={`/app/classes/${c.slug ?? c.id}`} className="text-sm font-medium text-ink hover:underline">{c.label}</Link>}
                  <p className="text-xs text-ink-3">{plural(c.subjects, "subject")}{c.class_teacher && ` · ${c.class_teacher}`}</p>
                </li>
              ))}
            </ul>
          ) : self ? <EmptyState icon="🏫" title="Not in a class yet" hint={audience === "parent" ? "The school adds your child to a class." : "Your school adds you to a class."} /> : <EmptyState icon="🏫" title="Not in a class" hint="Add them to a class from Classes." action={<Link href="/app/classes" className="text-sm font-semibold text-brand hover:underline">Go to Classes →</Link>} />}
        </Panel>
        <Panel title="Attendance" subtitle="Last 30 days">
          {att.marked ? (
            <Donut label="Attendance, last 30 days" centerLabel="days" size={120} slices={[
              { label: "Present", value: att.present, color: GREEN },
              { label: "Late", value: att.late, color: GOLD },
              { label: "Absent", value: att.absent, color: "var(--danger)" },
              { label: "Excused", value: att.excused, color: GREY },
            ]} />
          ) : <p className="text-sm text-ink-3">No attendance marked in the last 30 days.</p>}
        </Panel>
        <Panel title="Assignments">
          <Facts rows={[
            ["Assigned", asg.assigned],
            ["Handed in", asg.submitted],
            ["Graded", asg.graded],
            ["Missing", asg.missing, asg.missing > 0],
            ["Handed in late", asg.late, asg.late > 0],
            ["Average score", pctText(asg.avg_score_percent)],
          ]} />
        </Panel>
        <Panel title="Tests & AI tutor">
          <div className="space-y-4">
            <Meter label="Tests passed" value={s.quizzes.pass_percent ?? 0} color={GREEN} />
            <Facts rows={[["AI tutor sessions", s.ai_tutor.sessions], ["AI questions (30 days)", s.ai_tutor.questions_30d]]} />
          </div>
        </Panel>
      </>
    ),
  };
}

export function teacherView(t: TeacherInsights): RoleView {
  const a = t.assignments;
  return {
    stats: [
      { label: "Classes", value: t.classes.length, hint: plural(t.students, "student") },
      { label: "To grade", value: a.pending, hint: a.pending ? "submissions waiting" : "all caught up" },
      { label: "Assignments", value: a.created, hint: `${a.published} published · ${plural(a.submissions, "hand-in")}` },
      { label: "Tests & live", value: t.quizzes_created, hint: `${plural(t.live_classes.upcoming, "live class", "live classes")} upcoming` },
    ],
    main: (
      <>
        <Activity
          title="Teaching activity"
          subtitle="Last 30 days"
          days={t.activity_30d}
          series={[
            { key: "graded", label: "Submissions graded", color: GREEN, values: t.activity_30d.map((d) => d.graded) },
            { key: "assignments", label: "Assignments created", color: GOLD, values: t.activity_30d.map((d) => d.assignments) },
          ]}
        />
        <div className="grid gap-6 [&>*]:min-w-0 2xl:grid-cols-2">
          <Panel title="Classes taught" subtitle={plural(t.students, "student")} flush>
            {t.classes.length ? (
              <ul className="divide-y divide-line">
                {t.classes.map((c) => (
                  <li key={c.id} className="px-5 py-3">
                    <p className="flex items-center gap-2">
                      <Link href={`/app/classes/${c.slug ?? c.id}`} className="text-sm font-medium text-ink hover:underline">{c.label}</Link>
                      {c.is_class_teacher && <span className="rounded-full bg-primary-light px-2 py-0.5 text-[11px] font-medium text-ink-2 ring-1 ring-inset ring-line">Class teacher</span>}
                    </p>
                    <p className="truncate text-xs text-ink-3">{plural(c.students, "student")}{c.subjects.length ? ` · ${c.subjects.join(", ")}` : ""}</p>
                  </li>
                ))}
              </ul>
            ) : <EmptyState icon="🏫" title="No classes yet" hint="Assign them as class teacher or to a subject in Classes." />}
          </Panel>
          <Panel title="Recent hand-ins" subtitle="Work submitted to their assignments" flush>
            {t.recent_submissions.length ? (
              <ul className="divide-y divide-line">
                {t.recent_submissions.map((r) => (
                  <li key={r.id} className="flex items-center gap-3 px-5 py-3">
                    <Avatar name={r.student} size={32} />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium text-ink">{r.student}</p>
                      <p className="truncate text-xs text-ink-3">{r.assignment} · {since(r.submitted_at)}</p>
                    </div>
                    <StatusPill tone={r.graded ? "success" : "warning"}>{r.graded ? (r.score != null && r.max_marks ? `${r.score}/${r.max_marks}` : "Graded") : "To grade"}</StatusPill>
                  </li>
                ))}
              </ul>
            ) : <EmptyState icon="📥" title="No hand-ins yet" hint="Work students submit shows up here." />}
          </Panel>
        </div>
      </>
    ),
    side: (
      <>
        <Panel title="Grading">
          <div className="flex items-center gap-5">
            <ProgressRing value={a.submissions ? Math.round(((a.submissions - a.pending) / a.submissions) * 100) : null} label="Graded" caption="of hand-ins" size={88} color={GREEN} />
            <div className="flex-1"><Facts rows={[["Hand-ins", a.submissions], ["Graded", a.submissions - a.pending], ["Waiting", a.pending, a.pending > 0]]} /></div>
          </div>
        </Panel>
        <Panel title="Workload">
          <Facts rows={[
            ["Assignments created", a.created],
            ["Published", a.published],
            ["Tests created", t.quizzes_created],
            ["Live classes held", t.live_classes.held],
            ["Live classes upcoming", t.live_classes.upcoming],
          ]} />
        </Panel>
      </>
    ),
  };
}

export function parentView(p: ParentInsights): RoleView {
  const kids = p.children;
  const avg = (k: (c: (typeof kids)[number]) => number | null) => {
    const v = kids.map(k).filter((x): x is number => x !== null);
    return v.length ? Math.round(v.reduce((n, x) => n + x, 0) / v.length) : null;
  };
  return {
    stats: [
      { label: "Children", value: kids.length, hint: kids.length ? kids.map((c) => c.name.split(" ")[0]).join(", ") : "none linked" },
      { label: "Test average", value: pctText(avg((c) => c.avg_quiz_percent)), hint: "across their children" },
      { label: "Attendance (30 days)", value: pctText(avg((c) => c.attendance_30d_percent)), hint: "across their children" },
      { label: "Lessons completed", value: kids.reduce((n, c) => n + c.lessons_completed, 0), hint: "by their children" },
    ],
    main: (
      <>
        <Activity
          title="Children's learning"
          subtitle="Last 30 days, all linked children"
          days={p.activity_30d}
          series={[
            { key: "lessons", label: "Lessons completed", color: GOLD, values: p.activity_30d.map((d) => d.lessons) },
            { key: "quizzes", label: "Tests submitted", color: PLUM, values: p.activity_30d.map((d) => d.quizzes) },
          ]}
        />
        <Attempts title="Children's test results" rows={p.recent_attempts.map((a) => ({ ...a, sub: a.child }))} who="their children" />
      </>
    ),
    side: (
      <Panel title="Children at a glance" subtitle={kids.length ? plural(kids.length, "child", "children") : undefined} flush>
        {kids.length ? (
          <ul className="divide-y divide-line">
            {kids.map((c) => (
              <li key={c.id} className="space-y-3 px-5 py-4">
                <div className="flex items-center gap-3">
                  <Avatar name={c.name} size={36} />
                  <div className="min-w-0 flex-1">
                    <Link href={`/app/students/${c.public_id ?? c.id}`} className="block truncate text-sm font-medium text-ink hover:underline">{c.name}</Link>
                    <p className="truncate text-xs capitalize text-ink-3">{[c.relation, c.grade && `Grade ${c.grade}`, c.last_login_at ? `seen ${since(c.last_login_at)?.toLowerCase()}` : "never signed in"].filter(Boolean).join(" · ")}</p>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <Meter label="Test average" value={c.avg_quiz_percent ?? 0} color={BLUE} />
                  <Meter label="Attendance" value={c.attendance_30d_percent ?? 0} color={GREEN} />
                </div>
              </li>
            ))}
          </ul>
        ) : <EmptyState icon="👪" title="No children linked" hint="Link a student from the button above." />}
      </Panel>
    ),
  };
}
