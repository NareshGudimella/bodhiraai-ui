"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useEffect } from "react";
import { ProgressRing } from "@/components/charts/ProgressRing";
import {
  EmptyState,
  PageHero,
  Panel,
  StatusPill,
  Trail,
  heroPrimary,
  heroSecondary,
  rowClass,
  rowLinkClass,
} from "@/components/kit";
import { usePageData } from "@/components/browser-page";
import { mediaUrlBrowser } from "@/lib/media-browser";
import type { ClassDetail } from "@/lib/teacher-api";
import { RowArrow, plural } from "../../parts";
import { AddStudentButton, RosterList } from "./roster";

const day = (iso: string | null) =>
  iso
    ? new Date(iso).toLocaleDateString("en-IN", {
        dateStyle: "medium",
        timeZone: "UTC",
      })
    : "No due date";

/** 2026-11-30: loaded in the browser (not in legacy); the roster reloads the class after each change. */
export function ClassClient() {
  const router = useRouter();
  // useParams keeps non-ASCII slugs percent-encoded: decode before re-encoding (Hindi lesson slugs 404ed).
  const { id = "" } = useParams<{ id: string }>();
  const { data, gate, reload } = usePageData<ClassDetail>(
    `/teacher/classes/${encodeURIComponent(decodeURIComponent(id))}`,
    {},
    "class",
  );
  const slug = data?.class.slug;
  // Old numeric links go to the slug URL (the server version answered 308).
  useEffect(() => {
    if (slug && /^\d+$/.test(id))
      router.replace(`/app/classes/${encodeURIComponent(slug)}`);
  }, [slug, id, router]);
  if (gate) return gate;
  if (!data) return null;
  const { class: c, stats, assignments, recent_scores } = data;
  const students = [...c.students].sort((a, b) => a.name.localeCompare(b.name));
  const label = `Grade ${c.grade} - ${c.section}`;
  const base = `/app/classes/${c.slug ?? c.id}`;
  const active = students.filter((s) => s.status === "active").length;
  const avgScore = recent_scores.length
    ? Math.round(
        recent_scores.reduce((n, r) => n + r.percent, 0) / recent_scores.length,
      )
    : null;

  return (
    <div className="space-y-6">
      <Trail items={[{ href: "/app/classes", label: "Classes" }, { label }]} />
      <PageHero
        icon={<span className="font-semibold">{c.grade}</span>}
        eyebrow="Class"
        title={label}
        chips={[
          ...(c.academic_year
            ? [{ label: `A.Y ${c.academic_year}`, tone: "brand" as const }]
            : []),
          { label: `Section ${c.section}` },
          ...(students.length - active
            ? [
                {
                  label: `${students.length - active} not active`,
                  tone: "warning" as const,
                },
              ]
            : []),
        ]}
        details={[
          ["Class teacher", c.class_teacher?.name ?? "Not assigned"],
          [
            "Subjects",
            c.subjects.length
              ? c.subjects.map((s) => s.name).join(", ")
              : "None yet",
          ],
        ]}
        actions={
          <>
            <Link
              href={`/app/assignments/new?class=${encodeURIComponent(c.slug ?? String(c.id))}`}
              className={heroSecondary}
            >
              New assignment
            </Link>
            <Link href={`${base}/attendance`} className={heroPrimary}>
              Take attendance
            </Link>
          </>
        }
        stats={[
          {
            label: "Students",
            value: stats.students,
            hint: `${active} active`,
          },
          {
            label: "Subjects",
            value: stats.subjects,
            hint: stats.subjects ? "taught in this class" : "none linked",
          },
          {
            label: "Assignments",
            value: stats.assignments_count,
            hint: "set for this class",
          },
          {
            label: "Recent test average",
            value: avgScore === null ? "—" : `${avgScore}%`,
            hint: recent_scores.length
              ? `last ${plural(recent_scores.length, "attempt")}`
              : "no attempts yet",
          },
        ]}
        aside={
          <ProgressRing
            value={stats.attendance_percent}
            label="Attendance"
            caption="present, all time"
            size={76}
          />
        }
      />

      <div className="grid items-start gap-6 [&>*]:min-w-0 lg:grid-cols-[3fr_2fr]">
        <RosterList
          classId={c.id}
          onChanged={reload}
          action={
            <AddStudentButton
              classId={c.id}
              className={heroPrimary}
              onChanged={reload}
            />
          }
          students={students.map((s) => ({
            id: s.id,
            public_id: s.public_id,
            name: s.name,
            username: s.username,
            email: s.email,
            phone: s.phone,
            gender: s.gender,
            dob: s.dob ? s.dob.slice(0, 10) : null,
            status: s.status,
            roll_no: s.pivot.roll_no,
            avatar: mediaUrlBrowser(s.avatar),
          }))}
        />
        <div className="space-y-6">
          <Panel
            title="Subjects"
            subtitle={plural(c.subjects.length, "subject")}
          >
            {c.subjects.length ? (
              <ul className="flex flex-wrap gap-2">
                {c.subjects.map((s) => (
                  <li
                    key={s.id}
                    className="inline-flex items-center gap-1.5 rounded-full bg-page px-3 py-1 text-sm text-ink ring-1 ring-inset ring-line"
                  >
                    <span aria-hidden>{s.icon || "📘"}</span> {s.name}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm font-medium text-warning">
                No subjects linked yet
              </p>
            )}
          </Panel>
          <Panel
            title="Latest assignments"
            action={
              <Link
                href={`/app/assignments/new?class=${encodeURIComponent(c.slug ?? String(c.id))}`}
                className="text-sm font-medium text-primary-dark hover:underline"
              >
                + New
              </Link>
            }
            flush
          >
            {assignments.length ? (
              <ul className="divide-y divide-line">
                {assignments.map((a) => (
                  <li key={a.id} className={`${rowClass} py-3`}>
                    <div className="min-w-0 flex-1">
                      <Link
                        href={`/app/assignments/${a.slug ?? a.id}`}
                        className={`${rowLinkClass} text-sm`}
                      >
                        {a.title}
                      </Link>
                      <p className="text-xs text-ink-3">
                        Due {day(a.due_date)} · {plural(a.max_marks, "mark")}
                      </p>
                    </div>
                    {!a.is_published && (
                      <StatusPill tone="neutral">Draft</StatusPill>
                    )}
                    <RowArrow />
                  </li>
                ))}
              </ul>
            ) : (
              <EmptyState
                icon="📝"
                title="No assignments yet"
                hint="Set the first piece of work for this class."
              />
            )}
          </Panel>
          <Panel title="Recent test scores" flush>
            {recent_scores.length ? (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="bg-page/50 text-[11px] uppercase tracking-wide text-ink-3">
                    <tr>
                      <th className="px-5 py-2 font-medium">Student</th>
                      <th className="px-3 py-2 font-medium">Score</th>
                      <th className="px-5 py-2 text-right font-medium">When</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line">
                    {recent_scores.map((r, i) => (
                      <tr key={i}>
                        <td className="px-5 py-2.5 text-ink">{r.student}</td>
                        <td className="whitespace-nowrap px-3 py-2.5 tabular-nums text-ink-2">
                          {r.score}/{r.total}{" "}
                          <span
                            className={
                              r.percent >= 60 ? "text-success" : "text-warning"
                            }
                          >
                            · {r.percent}%
                          </span>
                        </td>
                        <td className="whitespace-nowrap px-5 py-2.5 text-right text-xs text-ink-3">
                          {r.submitted_at}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <EmptyState icon="📊" title="No test attempts yet" />
            )}
          </Panel>
        </div>
      </div>
    </div>
  );
}
