"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ProgressRing } from "@/components/charts/ProgressRing";
import { CHART_COLORS } from "@/components/charts/scale";
import {
  Chips,
  EmptyState,
  PageHero,
  Panel,
  StatusPill,
  heroPrimary,
  heroSecondary,
} from "@/components/kit";
import { startChat } from "@/lib/inbox-actions";
import { browserApi } from "@/lib/browser-api";
import type { parentApi } from "@/lib/parent-api";
import { ChildAvatar } from "./child-avatar";
import { usePageData } from "@/components/browser-page";
import ParentLoading from "@/app/(app)/parent/loading";
import { plural } from "./children/[id]/child-header";

type Home = Awaited<ReturnType<typeof parentApi.home>>;
type Child = Awaited<ReturnType<typeof parentApi.child>>;
type Assignments = Awaited<ReturnType<typeof parentApi.assignments>>;

const ALERT_ICON: Record<string, string> = {
  attendance: "📅",
  performance: "📉",
  assignment: "📝",
};
/** Legacy home view: each alert type links to the matching child page. */
const ALERT_LINK: Record<string, { path: string; label: string }> = {
  assignment: { path: "/assignments", label: "View Assignment" },
  attendance: { path: "/attendance", label: "View Attendance" },
  performance: { path: "/performance", label: "View Performance" },
};

const avg = (xs: number[]) =>
  xs.length ? Math.round(xs.reduce((a, b) => a + b, 0) / xs.length) : 0;

/** 2026-11-30: loaded in the browser (not in legacy). */
export function ParentHomeClient() {
  const { data, gate } = usePageData<Home>(
    "/parent/home",
    undefined,
    "this page",
    <ParentLoading />,
  );
  const [extra, setExtra] = useState<{
    key: string;
    list: {
      c: Home["children"][number];
      id: string;
      assignments: Assignments["assignments"];
      tests: Child["recent_quizzes"];
    }[];
  } | null>(null);
  // not in legacy (2026-11-29): work due and recent tests across every child (one call each per child).
  const key = data?.children.map((c) => c.public_id ?? c.id).join(",") ?? null;
  useEffect(() => {
    if (!data || key === null) return;
    let live = true;
    void Promise.all(
      data.children.map(async (c) => {
        const id = String(c.public_id ?? c.id);
        const [a, d] = await Promise.all([
          browserApi<Assignments>(
            `/parent/children/${encodeURIComponent(id)}/assignments`,
          ).catch(() => null),
          browserApi<Child>(`/parent/children/${encodeURIComponent(id)}`).catch(
            () => null,
          ),
        ]);
        return {
          c,
          id,
          assignments: a?.data.assignments ?? [],
          tests: d?.data.recent_quizzes ?? [],
        };
      }),
    ).then((list) => live && setExtra({ key, list }));
    return () => {
      live = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- reload only when the children change
  }, [key]);
  if (!data) return gate;
  const { parent, children, alerts } = data;
  const perChild = extra?.key === key ? extra.list : null;
  const due = (perChild ?? [])
    .flatMap(({ c, id, assignments }) =>
      assignments
        .filter((x) => x.status === "pending" || x.status === "missed")
        .map((x) => ({ ...x, child: c.name, childId: id })),
    )
    .sort((x, y) => (x.due_date ?? "9999").localeCompare(y.due_date ?? "9999"))
    .slice(0, 6);
  // Each child's list is already newest first; `submitted_at` arrives formatted ("5 months ago").
  const tests = (perChild ?? [])
    .flatMap(({ c, id, tests }) =>
      tests.map((t) => ({ ...t, child: c.name, childId: id })),
    )
    .slice(0, 6);
  // `child_id` is not in legacy; fall back to the child's name for older APIs.
  const childIdFor = (a: (typeof alerts)[number]) => {
    const kid =
      a.child_id === undefined
        ? children.find((c) => c.name === a.child)
        : undefined;
    return a.child_public_id ?? a.child_id ?? kid?.public_id ?? kid?.id;
  };
  const pending = children.reduce((n, c) => n + c.stats.pending_assignments, 0);
  return (
    <div className="space-y-6">
      <PageHero
        eyebrow="Parent dashboard"
        title={`Hello, ${parent.name.split(" ")[0]}`}
        subtitle="How your children are doing."
        actions={
          <Link href="/app/messages" className={heroSecondary}>
            💬 Messages
          </Link>
        }
        stats={[
          {
            label: "Children",
            value: children.length,
            hint: children.length
              ? "linked to your account"
              : "none linked yet",
          },
          {
            label: "Attendance",
            value: children.length
              ? `${avg(children.map((c) => c.stats.attendance_percent))}%`
              : "—",
            hint: children.length > 1 ? "average across children" : undefined,
          },
          {
            label: "Test average",
            value: children.length
              ? `${avg(children.map((c) => c.stats.avg_quiz_percent))}%`
              : "—",
            hint: children.length > 1 ? "average across children" : undefined,
          },
          {
            label: "Pending work",
            value: pending,
            hint: pending
              ? plural(pending, "assignment") + " to submit"
              : "All caught up",
          },
        ]}
      />

      {alerts.length > 0 && (
        <Panel
          title="Needs attention"
          subtitle={plural(alerts.length, "alert")}
          flush
        >
          <ul className="divide-y divide-line">
            {alerts.map((a, i) => {
              const id = childIdFor(a);
              const link = ALERT_LINK[a.type];
              return (
                <li
                  key={i}
                  className="flex flex-wrap items-center gap-3 px-5 py-3 text-sm"
                >
                  <span
                    aria-hidden
                    className="grid size-9 shrink-0 place-items-center rounded-lg bg-danger-light ring-1 ring-inset ring-danger/20"
                  >
                    {ALERT_ICON[a.type] ?? "⚠️"}
                  </span>
                  <span className="min-w-0 flex-1 basis-48 text-ink-2">
                    <strong className="font-semibold text-ink">
                      {a.child}:
                    </strong>{" "}
                    {a.message}
                  </span>
                  {id !== undefined && (
                    <Link
                      href={`/app/children/${id}${link?.path ?? ""}`}
                      className={`${heroSecondary} shrink-0 py-1.5 text-xs`}
                    >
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
        <h2
          id="children-title"
          className="mb-3 text-base font-semibold text-ink"
        >
          Children
        </h2>
        {children.length ? (
          <ul className="grid gap-4 [&>*]:min-w-0 md:grid-cols-2">
            {children.map((c, i) => {
              const href = `/app/children/${c.public_id ?? c.id}`;
              const tint = CHART_COLORS[i % 4];
              const s = c.stats;
              return (
                <li
                  key={c.id}
                  className="relative overflow-hidden rounded-2xl bg-card shadow-card ring-1 ring-line"
                >
                  <div
                    aria-hidden
                    className="pointer-events-none absolute inset-0"
                    style={{
                      background: `linear-gradient(135deg, color-mix(in srgb, ${tint} 14%, transparent) 0%, transparent 60%)`,
                    }}
                  />
                  <div className="relative p-5">
                    <div className="flex items-start gap-4">
                      <ChildAvatar
                        name={c.name}
                        avatar={c.avatar}
                        size="size-14"
                        className="rounded-2xl text-xl"
                      />
                      <div className="min-w-0 flex-1">
                        <Link
                          href={href}
                          className="text-lg font-semibold tracking-tight text-ink hover:underline"
                        >
                          {c.name}
                        </Link>
                        <div className="mt-1.5">
                          <Chips
                            items={[
                              ...(c.grade
                                ? [
                                    {
                                      label: `Grade ${c.grade}`,
                                      tone: "brand" as const,
                                    },
                                  ]
                                : []),
                              ...(c.school
                                ? [
                                    {
                                      label: c.school,
                                      tone: "outline" as const,
                                    },
                                  ]
                                : []),
                              ...(c.relation
                                ? [
                                    {
                                      label: `You: ${c.relation.charAt(0).toUpperCase()}${c.relation.slice(1)}`,
                                    },
                                  ]
                                : []),
                            ]}
                          />
                        </div>
                      </div>
                    </div>
                    <div className="mt-5 grid grid-cols-2 items-center gap-4 sm:grid-cols-[auto_auto_minmax(0,1fr)]">
                      <ProgressRing
                        value={s.attendance_total ? s.attendance_percent : null}
                        label="Attendance"
                        size={80}
                        color="var(--success)"
                      />
                      <ProgressRing
                        value={s.quizzes_attempted ? s.avg_quiz_percent : null}
                        label="Test avg"
                        size={80}
                        color={tint}
                      />
                      <dl className="col-span-2 grid grid-cols-2 gap-2 sm:col-span-1">
                        <div className="rounded-xl bg-card/80 px-3 py-2 ring-1 ring-line">
                          <dt className="text-[11px] font-medium text-ink-3">
                            Lessons completed
                          </dt>
                          <dd className="text-xl font-semibold tabular-nums text-ink">
                            {s.lessons_completed}
                          </dd>
                        </div>
                        <div
                          className={`rounded-xl px-3 py-2 ring-1 ${s.pending_assignments ? "bg-warning-light ring-warning/25" : "bg-card/80 ring-line"}`}
                        >
                          <dt className="text-[11px] font-medium text-ink-3">
                            Pending
                          </dt>
                          <dd
                            className={`text-xl font-semibold tabular-nums ${s.pending_assignments ? "text-warning" : "text-ink"}`}
                          >
                            {s.pending_assignments}
                          </dd>
                        </div>
                      </dl>
                    </div>
                    <div className="mt-5 flex flex-wrap gap-2 border-t border-line pt-4">
                      <Link href={href} className={heroPrimary}>
                        Overview
                      </Link>
                      <Link
                        href={`${href}/performance`}
                        className={heroSecondary}
                      >
                        Performance
                      </Link>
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
            <EmptyState
              icon="👨‍👩‍👧"
              title="No children linked yet"
              hint="No children are linked to your account yet. Contact the school."
            />
          </Panel>
        )}
      </section>

      {children.length > 0 && !perChild && (
        <div
          aria-busy="true"
          aria-label="Loading"
          className="h-64 animate-pulse rounded-2xl bg-card ring-1 ring-line"
        />
      )}
      {children.length > 0 && perChild && (
        <div className="grid gap-6 [&>*]:min-w-0 xl:grid-cols-2">
          <Panel
            title="Coming up"
            subtitle="Assignments still to hand in"
            flush
          >
            {due.length ? (
              <ul className="divide-y divide-line">
                {due.map((a) => (
                  <li
                    key={`${a.childId}-${a.id}`}
                    className="relative flex items-center gap-3 px-5 py-3 transition hover:bg-page"
                  >
                    <span
                      aria-hidden
                      className="grid size-9 shrink-0 place-items-center rounded-lg bg-page ring-1 ring-line"
                    >
                      📝
                    </span>
                    <div className="min-w-0 flex-1">
                      <Link
                        href={`/app/children/${a.childId}/assignments`}
                        className="block truncate text-sm font-medium text-ink after:absolute after:inset-0 hover:underline"
                      >
                        {a.title}
                      </Link>
                      <p className="truncate text-xs text-ink-3">
                        {[children.length > 1 && a.child, a.subject]
                          .filter(Boolean)
                          .join(" · ")}
                      </p>
                    </div>
                    <StatusPill
                      tone={a.status === "missed" ? "danger" : "warning"}
                    >
                      {a.status === "missed"
                        ? "Missed"
                        : a.due_date
                          ? `Due ${new Date(a.due_date).toLocaleDateString("en-IN", { day: "numeric", month: "short", timeZone: "Asia/Kolkata" })}`
                          : "To hand in"}
                    </StatusPill>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="px-5 py-6 text-center text-sm text-ink-3">
                Nothing to hand in. 🎉
              </p>
            )}
          </Panel>
          <Panel title="Latest test results" subtitle="Most recent first" flush>
            {tests.length ? (
              <ul className="divide-y divide-line">
                {tests.map((t, i) => (
                  <li key={i} className="flex items-center gap-3 px-5 py-3">
                    <span
                      aria-hidden
                      className="grid size-9 shrink-0 place-items-center rounded-lg bg-page ring-1 ring-line"
                    >
                      ❓
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium text-ink">
                        {t.title ?? "Test"}
                      </p>
                      <p className="truncate text-xs text-ink-3">
                        {[
                          children.length > 1 && t.child,
                          t.subject,
                          t.submitted_at,
                        ]
                          .filter(Boolean)
                          .join(" · ")}
                      </p>
                    </div>
                    <StatusPill
                      tone={
                        t.percent >= 75
                          ? "success"
                          : t.percent >= 50
                            ? "warning"
                            : "danger"
                      }
                    >
                      {t.percent}%
                    </StatusPill>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="px-5 py-6 text-center text-sm text-ink-3">
                No tests taken yet.
              </p>
            )}
          </Panel>
        </div>
      )}
    </div>
  );
}
