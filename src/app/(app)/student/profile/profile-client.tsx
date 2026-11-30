"use client";

import Link from "next/link";
import {
  EmptyState,
  PageHero,
  Panel,
  StatusPill,
  heroPrimary,
  heroSecondary,
} from "@/components/kit";
import { ProgressBar } from "@/components/ui";
import { mediaUrlBrowser } from "@/lib/media-browser";
import type { StudentProfile } from "@/lib/student-api";
import { usePageData } from "@/components/browser-page";
import { AttendanceCalendar } from "./attendance-calendar";
import { plural } from "../parts";

const monthYear = (iso: string | null) =>
  iso
    ? new Date(iso).toLocaleDateString("en-US", {
        month: "short",
        year: "numeric",
        timeZone: "UTC",
      })
    : "—";
const day = (iso: string | null) =>
  iso
    ? new Date(iso).toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric",
        timeZone: "UTC",
      })
    : "";

/** 2026-11-30: loaded in the browser (not in legacy). Legacy student/profile.blade.php: hero details, statistics, test reports, attendance, AI usage, achievements. */
export function ProfileClient() {
  const { data: p, gate } = usePageData<StudentProfile>(
    "/student/profile",
    {},
    "your profile",
  );
  if (gate || !p) return gate;
  const { student, attendance: att, ai_usage: ai } = p;
  const avatar = mediaUrlBrowser(student.avatar);

  const details: [string, string][] = [
    ["Grade", student.grade ? `Grade ${student.grade}` : "—"],
    ["Board / Syllabus", p.board ?? p.syllabus ?? "—"],
    [
      p.is_individual ? "Membership" : "School",
      p.is_individual ? "Individual Learner" : (p.school_name ?? "Bodhira.ai"),
    ],
    ["Email", student.email ?? "—"],
    ["Phone", student.phone ?? "—"],
    ["Member Since", monthYear(student.created_at)],
  ];

  return (
    <div className="space-y-6">
      <PageHero
        icon={
          avatar ? (
            // Avatars are signed private files: a plain <img>, not next/image.
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={avatar}
              alt=""
              className="size-full rounded-2xl object-cover"
            />
          ) : (
            <span className="font-semibold">{student.name.charAt(0)}</span>
          )
        }
        eyebrow="My profile"
        title={student.name}
        chips={[
          { label: `Level ${p.level}`, tone: "brand" },
          { label: `⭐ ${p.xp.toLocaleString("en-IN")} XP`, tone: "neutral" },
          {
            label: `🔥 ${plural(p.streak_days, "day")} streak`,
            tone: p.streak_days ? "success" : "outline",
          },
        ]}
        details={details}
        actions={
          <>
            {/* A file download, not a page: a plain anchor, so Next does not prefetch the PDF. */}
            <a href="/app/profile/report" className={heroPrimary}>
              ⬇ Download Report
            </a>
            <Link href="/app/settings" className={heroSecondary}>
              ✏️ Edit Profile
            </Link>
            {p.is_individual && (
              <Link href="/app/plan" className={heroSecondary}>
                💳 My Plan
              </Link>
            )}
          </>
        }
        stats={[
          {
            label: "XP",
            value: p.xp.toLocaleString("en-IN"),
            hint: `Level ${p.level}`,
          },
          { label: "Day streak", value: `${p.streak_days} 🔥` },
          { label: "Lessons done", value: p.lessons_completed },
          { label: "Tests taken", value: p.quizzes_attempted },
          { label: "Average score", value: `${p.avg_score_percent}%` },
          { label: "Badges earned", value: p.badges_count },
        ]}
      />

      <Panel
        title="Test Reports"
        subtitle={
          p.attempts.length ? plural(p.attempts.length, "attempt") : undefined
        }
        action={
          p.attempts.length ? (
            <a
              href="/app/profile/report"
              className="text-sm font-medium text-primary-dark hover:underline"
            >
              ⬇ Download all (PDF)
            </a>
          ) : undefined
        }
        flush
      >
        {p.attempts.length ? (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-line bg-page/50 text-xs uppercase tracking-wide text-ink-3">
                <tr>
                  <th className="px-5 py-3 font-semibold">Test</th>
                  <th className="hidden px-4 py-3 font-semibold sm:table-cell">
                    Subject
                  </th>
                  <th className="px-4 py-3 font-semibold">Score</th>
                  <th className="hidden px-4 py-3 font-semibold sm:table-cell">
                    Result
                  </th>
                  <th className="hidden px-4 py-3 font-semibold md:table-cell">
                    Date
                  </th>
                  <th />
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {p.attempts.map((a) => (
                  <tr
                    key={a.id}
                    className="transition hover:bg-primary-light/40"
                  >
                    <td className="px-5 py-3 font-medium text-ink">
                      {a.title ?? "Test"}
                    </td>
                    <td className="hidden px-4 py-3 text-ink-2 sm:table-cell">
                      {a.subject ?? "—"}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3">
                      <span
                        className={`font-semibold tabular-nums ${a.passed ? "text-success" : "text-danger"}`}
                      >
                        {a.score}/{a.total_marks}
                      </span>{" "}
                      <span className="text-xs text-ink-3">({a.percent}%)</span>
                    </td>
                    <td className="hidden px-4 py-3 sm:table-cell">
                      <StatusPill tone={a.passed ? "success" : "danger"}>
                        {a.passed ? "Passed" : "Failed"}
                      </StatusPill>
                    </td>
                    <td className="hidden whitespace-nowrap px-4 py-3 text-ink-3 md:table-cell">
                      {day(a.submitted_at)}
                    </td>
                    <td className="px-5 py-3 text-right">
                      <Link
                        href={`/app/tests/results/${a.public_id ?? a.id}`}
                        className="whitespace-nowrap font-medium text-primary-dark hover:underline"
                      >
                        View →
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <EmptyState
            icon="📝"
            title="No test reports yet"
            hint="Take a test to see your results here."
          />
        )}
      </Panel>

      <div className="grid gap-6 [&>*]:min-w-0 lg:grid-cols-2 lg:items-start">
        <Panel
          title="Attendance"
          subtitle={att.total > 0 ? `${att.percent}% present` : undefined}
        >
          {att.total > 0 ? (
            <AttendanceCalendar
              records={att.records}
              percent={att.percent}
              total={att.total}
            />
          ) : (
            <EmptyState
              icon="🗓"
              title="No attendance yet"
              hint={
                p.is_individual
                  ? "Attendance applies to school programs."
                  : "Your attendance will appear here."
              }
            />
          )}
        </Panel>

        <Panel
          title="AI Tutor Usage"
          action={
            <Link
              href="/app/ai-tutor"
              className="text-sm font-medium text-primary-dark hover:underline"
            >
              Open AI Doubt Solver →
            </Link>
          }
        >
          <div className="grid grid-cols-2 overflow-hidden rounded-xl ring-1 ring-line">
            <div className="px-4 py-3">
              <p className="text-xs text-ink-3">Conversations</p>
              <p className="text-2xl font-semibold tabular-nums tracking-tight text-ink">
                {ai.sessions.toLocaleString("en-IN")}
              </p>
            </div>
            <div className="border-l border-line px-4 py-3">
              <p className="text-xs text-ink-3">Messages</p>
              <p className="text-2xl font-semibold tabular-nums tracking-tight text-ink">
                {ai.messages.toLocaleString("en-IN")}
              </p>
            </div>
          </div>
          <div className="mt-5">
            <div className="mb-1.5 flex justify-between text-sm">
              <span className="font-medium text-ink">
                ⚡ AI credits left today
              </span>
              <b className="tabular-nums text-ink">
                {ai.remaining.toLocaleString("en-IN")} /{" "}
                {ai.limit.toLocaleString("en-IN")}
              </b>
            </div>
            <ProgressBar value={Math.max(2, 100 - ai.used_percent)} />
            <p className="mt-1 text-xs text-ink-3">
              {ai.used_percent}% used · {ai.tokens.toLocaleString("en-IN")}{" "}
              tokens spent · resets tomorrow
            </p>
          </div>
          <div className="mt-5">
            <p className="mb-1.5 text-sm font-medium text-ink">
              🎯 What you ask about
            </p>
            <div className="flex h-2 overflow-hidden rounded-full bg-line/70">
              <span
                className="bg-brand"
                style={{ width: `${ai.subject_pct}%` }}
              />
              <span
                className="bg-primary"
                style={{ width: `${ai.other_pct}%` }}
              />
            </div>
            <p className="mt-2 flex flex-wrap gap-x-4 text-xs text-ink-2">
              <span className="inline-flex items-center gap-1.5">
                <i aria-hidden className="size-2 rounded-full bg-brand" />
                Subject doubts <b>{ai.subject_pct}%</b> ({ai.subject_count})
              </span>
              <span className="inline-flex items-center gap-1.5">
                <i aria-hidden className="size-2 rounded-full bg-primary" />
                Other doubts <b>{ai.other_pct}%</b> ({ai.other_count})
              </span>
            </p>
          </div>
        </Panel>
      </div>

      <Panel
        title="Recent achievements"
        action={
          <Link
            href="/app/badges"
            className="text-sm font-medium text-primary-dark hover:underline"
          >
            All badges →
          </Link>
        }
        flush={!p.achievements.length}
      >
        {p.achievements.length ? (
          <ul className="grid gap-3 [&>*]:min-w-0 sm:grid-cols-2 lg:grid-cols-3">
            {p.achievements.map((a) => (
              <li
                key={a.id}
                className="flex items-center gap-3 rounded-xl bg-page/60 p-3 ring-1 ring-line"
              >
                <span
                  aria-hidden
                  className="grid size-11 shrink-0 place-items-center rounded-xl bg-card text-2xl ring-1 ring-line"
                >
                  {a.icon ?? "🏅"}
                </span>
                <div className="min-w-0">
                  <p className="truncate font-medium text-ink">{a.title}</p>
                  <p className="text-xs text-ink-3">
                    {new Date(a.earned_at).toLocaleDateString("en-IN", {
                      dateStyle: "medium",
                    })}
                  </p>
                </div>
              </li>
            ))}
          </ul>
        ) : (
          <EmptyState
            icon="🏅"
            title="No badges yet"
            hint="Pass a test to earn your first badge."
          />
        )}
      </Panel>
    </div>
  );
}
