"use client";

import { ResetPasswordButton } from "@/components/reset-password";
import { useParams, useRouter } from "next/navigation";
import { useEffect } from "react";
import { Donut } from "@/components/charts/Donut";
import { ProgressRing } from "@/components/charts/ProgressRing";
import { CHART_COLORS } from "@/components/charts/scale";
import {
  EmptyState,
  PageHero,
  Panel,
  StatusPill,
  Trail,
  heroPrimary,
  heroSecondary,
} from "@/components/kit";
import { ProgressBar } from "@/components/ui";
import { usePageData } from "@/components/browser-page";
import { startChat } from "@/lib/inbox-actions";
import { mediaUrlBrowser } from "@/lib/media-browser";
import type { TeacherStudentProfile } from "@/lib/teacher-api";
import { Avatar, plural } from "../../parts";

const RATING: Record<
  string,
  { label: string; tone: "success" | "warning" | "danger" }
> = {
  strong: { label: "Strong", tone: "success" },
  fair: { label: "Fair", tone: "warning" },
  weak: { label: "Weak", tone: "danger" },
};
const STATUS_TONE: Record<string, "success" | "warning" | "danger"> = {
  active: "success",
  on_hold: "warning",
  blocked: "danger",
};

const cap = (v: string) => v.charAt(0).toUpperCase() + v.slice(1);

/** 2026-11-30: loaded in the browser (not in legacy); "Chat with parent" stays a Server Action (it redirects into the chat). */
export function TeacherStudentClient() {
  const router = useRouter();
  const { id = "" } = useParams<{ id: string }>();
  const { data: p, gate } = usePageData<TeacherStudentProfile>(
    `/teacher/students/${encodeURIComponent(id)}`,
    {},
    "student",
  );
  const publicId = p?.student.public_id;
  // Old numeric links go to the public-id URL (the server version answered 308).
  useEffect(() => {
    if (publicId && /^\d+$/.test(id))
      router.replace(`/app/students/${encodeURIComponent(publicId)}`);
  }, [publicId, id, router]);
  if (gate) return gate;
  if (!p) return null;
  const s = p.student;
  const att = p.attendance.totals;
  const lastLogin = s.last_login_at
    ? new Date(s.last_login_at).toLocaleString("en-IN", {
        dateStyle: "medium",
        timeStyle: "short",
        timeZone: "UTC",
      })
    : "never";
  const [, BLUE, GREEN, , GREY] = CHART_COLORS;
  const chatParent = startChat.bind(null, "with-parent", s.id);

  return (
    <div className="space-y-6">
      <Trail
        items={[{ href: "/app/classes", label: "Classes" }, { label: s.name }]}
      />
      <PageHero
        icon={
          <Avatar
            src={mediaUrlBrowser(s.avatar)}
            name={s.name}
            className="size-full rounded-2xl text-3xl"
          />
        }
        eyebrow="Student"
        title={s.name}
        chips={[
          ...(s.grade
            ? [{ label: `Grade ${s.grade}`, tone: "brand" as const }]
            : []),
          ...(s.gender ? [{ label: cap(s.gender) }] : []),
          {
            label: cap(s.status.replace(/_/g, " ")),
            tone: STATUS_TONE[s.status] ?? "neutral",
          },
        ]}
        details={[
          ["School", s.school?.name ?? "—"],
          ["Username", s.username ?? "—"],
          [
            "Contact",
            [s.email, s.phone].filter(Boolean).join(" · ") ||
              "No contact details",
          ],
          ["Last login", lastLogin],
        ]}
        actions={
          <>
            {p.parents.length > 0 && (
              <form action={chatParent}>
                <button className={heroPrimary}>💬 Chat with parent</button>
              </form>
            )}
            {/* not in legacy (2026-12-05): a teacher may reset the password of a student of their classes and of that student's parents. */}
            <ResetPasswordButton user={{ id: s.id, name: s.name, status: s.status }} className={heroSecondary} />
          </>
        }
        stats={[
          {
            label: "Avg test score",
            value: `${p.stats.avg_quiz_percent}%`,
            hint: plural(p.stats.quizzes_attempted, "test", "tests"),
          },
          {
            label: "Lessons completed",
            value: p.stats.lessons_completed,
            hint: `${p.stats.lessons_started} started`,
          },
          {
            label: "Pending assignments",
            value: p.stats.pending_assignments,
            hint:
              p.stats.pending_assignments > 0
                ? "Needs attention"
                : "All caught up",
          },
          {
            label: "Days present",
            value: `${p.stats.attendance_present}/${p.stats.attendance_total}`,
            hint:
              p.stats.attendance_percent >= 75
                ? "Good standing"
                : "Below 75% threshold",
          },
        ]}
        aside={
          <ProgressRing
            value={p.stats.attendance_percent}
            label="Attendance"
            caption="all time"
            size={76}
            color={p.stats.attendance_percent >= 75 ? GREEN : "var(--warning)"}
          />
        }
      />

      <Panel
        title="Subject performance"
        subtitle={
          p.overall_avg > 0
            ? `Overall average ${p.overall_avg}%`
            : "From test attempts"
        }
      >
        {p.subjects.length ? (
          <ul className="grid gap-x-8 gap-y-5 [&>*]:min-w-0 sm:grid-cols-2 xl:grid-cols-3">
            {p.subjects.map((row) => {
              const r = RATING[row.rating] ?? RATING.weak;
              return (
                <li key={row.subject_id}>
                  <div className="mb-1.5 flex items-center justify-between gap-2 text-sm">
                    <span className="truncate font-medium text-ink">
                      {row.icon ?? "📘"} {row.subject}
                    </span>
                    <StatusPill tone={r.tone}>{r.label}</StatusPill>
                  </div>
                  <ProgressBar value={row.avg_percent} />
                  <p className="mt-1 flex justify-between text-xs text-ink-3">
                    <span>
                      {plural(row.attempts, "attempt")} · highest {row.highest}
                    </span>
                    <span className="font-semibold tabular-nums text-ink-2">
                      {row.avg_percent}%
                    </span>
                  </p>
                </li>
              );
            })}
          </ul>
        ) : (
          <EmptyState
            icon="📊"
            title="No test attempts yet"
            hint="Performance shows once the student takes tests."
          />
        )}
      </Panel>

      <div className="grid items-start gap-6 [&>*]:min-w-0 lg:grid-cols-2">
        <div className="space-y-6">
          <Panel title="Attendance" subtitle={p.attendance.month_label}>
            <Donut
              label={`Attendance, ${p.attendance.month_label}`}
              centerLabel="days"
              size={120}
              slices={[
                { label: "Present", value: att.present, color: GREEN },
                { label: "Absent", value: att.absent, color: "var(--danger)" },
                { label: "Late", value: att.late, color: BLUE },
                { label: "Excused", value: att.excused, color: GREY },
              ]}
            />
          </Panel>
          <Panel title="Recent lessons" flush>
            {p.recent_lessons.length ? (
              <ul className="divide-y divide-line">
                {p.recent_lessons.map((l, i) => (
                  <li key={i} className="px-5 py-3">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium text-ink">
                          {l.title}
                        </p>
                        <p className="text-xs text-ink-3">
                          {[l.subject, l.last_viewed_at]
                            .filter(Boolean)
                            .join(" · ")}
                        </p>
                      </div>
                      <StatusPill
                        tone={l.status === "completed" ? "success" : "neutral"}
                      >
                        {l.status === "completed"
                          ? "Completed"
                          : `${l.progress}%`}
                      </StatusPill>
                    </div>
                    <div className="mt-2">
                      <ProgressBar
                        value={l.progress}
                        done={l.status === "completed"}
                      />
                    </div>
                  </li>
                ))}
              </ul>
            ) : (
              <EmptyState icon="📖" title="No lessons started yet" />
            )}
          </Panel>
        </div>
        <div className="space-y-6">
          <Panel title="Parent / guardian" flush>
            {p.parents.length ? (
              <ul className="divide-y divide-line">
                {p.parents.map((par) => (
                  <li key={par.id} className="px-5 py-4">
                    <div className="flex items-center gap-3">
                      <Avatar
                        src={mediaUrlBrowser(par.avatar)}
                        name={par.name}
                      />
                      <div className="min-w-0 flex-1">
                        <p className="font-medium text-ink">{par.name}</p>
                        <p className="truncate text-xs text-ink-3">
                          {par.relation ? cap(par.relation) : "Guardian"}
                          {(par.phone || par.email) &&
                            ` · ${[par.phone, par.email].filter(Boolean).join(" · ")}`}
                        </p>
                      </div>
                    </div>
                    <div className="mt-3 flex flex-wrap gap-2">
                      <form action={chatParent}>
                        <button className={heroPrimary}>💬 Chat</button>
                      </form>
                      {par.phone && (
                        <a href={`tel:${par.phone}`} className={heroSecondary}>
                          📞 Call
                        </a>
                      )}
                      {par.email && (
                        <a
                          href={`mailto:${par.email}`}
                          className={heroSecondary}
                        >
                          ✉️ Email
                        </a>
                      )}
                      {/* not in legacy (2026-12-06): an invited parent has no password yet, so no reset. */}
                      {par.status === "invited" ? (
                        <span className="self-center text-xs text-ink-3">Invite pending</span>
                      ) : (
                        <ResetPasswordButton user={par} className={heroSecondary} />
                      )}
                    </div>
                  </li>
                ))}
              </ul>
            ) : (
              <EmptyState icon="👪" title="No parent linked to this student" />
            )}
          </Panel>
          <Panel title="Recent test scores" flush>
            {p.recent_quizzes.length ? (
              <ul className="divide-y divide-line">
                {p.recent_quizzes.map((q, i) => (
                  <li
                    key={i}
                    className="flex items-start justify-between gap-3 px-5 py-3"
                  >
                    <span className="min-w-0">
                      <span className="block truncate text-sm font-medium text-ink">
                        {q.title}
                      </span>
                      <span className="block text-xs text-ink-3">
                        {[q.subject, q.submitted_at]
                          .filter(Boolean)
                          .join(" · ")}
                      </span>
                    </span>
                    <StatusPill tone={q.percent >= 60 ? "success" : "warning"}>
                      {q.score}/{q.total} · {q.percent}%
                    </StatusPill>
                  </li>
                ))}
              </ul>
            ) : (
              <EmptyState icon="❓" title="No tests taken yet" />
            )}
          </Panel>
          <Panel title="AI tutor activity" flush>
            {p.ai_activity.length ? (
              <ul className="divide-y divide-line">
                {p.ai_activity.map((a) => (
                  <li
                    key={a.id}
                    className="flex items-start justify-between gap-3 px-5 py-3"
                  >
                    <span className="min-w-0">
                      <span className="block truncate text-sm text-ink">
                        {a.title}
                      </span>
                      <span className="block text-xs text-ink-3">
                        {plural(a.messages_count, "message")} · {a.last_at}
                      </span>
                    </span>
                    <StatusPill tone="neutral">{cap(a.mode)}</StatusPill>
                  </li>
                ))}
              </ul>
            ) : (
              <EmptyState icon="🤖" title="Hasn't used the AI tutor yet" />
            )}
          </Panel>
        </div>
      </div>
    </div>
  );
}
