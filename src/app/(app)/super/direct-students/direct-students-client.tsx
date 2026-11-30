"use client";

import Link from "next/link";
import { ProgressRing } from "@/components/charts/ProgressRing";
import {
  EmptyState,
  PageHero,
  Panel,
  Segmented,
  StatusPill,
  heroPrimary,
  rowClass,
  rowLinkClass,
} from "@/components/kit";
import { useSearchParams } from "next/navigation";
import { PageSkeleton, usePageData } from "@/components/browser-page";
import { useShell } from "@/components/client-shell";
import { Pagination, toParams } from "@/components/list-tools";
import type { PageMeta } from "@/lib/admin-api";
import { mjY } from "@/lib/money";
import { LoginAsButton } from "@/components/login-as-button";
import { boardLabel } from "@/lib/boards";
import type { DirectStudent } from "@/lib/super-api";
import { tone } from "../format";
import {
  InstitutionAvatar,
  ago,
  daysUntil,
} from "../institutions/institution-parts";
import { useCounts } from "../browser-kit";
import {
  ARROW,
  SearchForm,
  hrefWith,
  plural,
} from "../institutions/list-parts";

const BASE = "/app/individual-students";
const subTone = (s: string) =>
  (s === "active" ? "success" : s === "trialing" ? "warning" : "neutral") as
    "success" | "warning" | "neutral";
/** Plan tabs: the latest subscription's status (API `sub`). */
const PLAN_TABS: [string, string][] = [
  ["", "All"],
  ["trialing", "On trial"],
  ["active", "Active plan"],
  ["none", "No plan"],
];

/** "Trial ends in 3 days" / "Renews 12 Dec 2026" / "Trial ended", amber within 3 days, red when past. */
function PlanTiming({
  sub,
}: {
  sub: NonNullable<DirectStudent["subscription"]>;
}) {
  const trial = sub.status === "trialing";
  const end = trial ? sub.trial_ends_at : sub.current_period_end;
  if (!end) return null;
  const n = daysUntil(end);
  const cls =
    n < 0 ? "text-danger" : n <= 3 ? "font-medium text-warning" : "text-ink-3";
  const text =
    n < 0
      ? trial
        ? "Trial ended"
        : "Period ended"
      : trial
        ? n === 0
          ? "Trial ends today"
          : `Trial ends in ${n} day${n === 1 ? "" : "s"}`
        : `Renews ${mjY(end)}`;
  return <span className={`text-[11px] ${cls}`}>{text}</span>;
}

/** not in legacy: individual students (Bodhira Direct), added by super, sales or accounts with the self sign-up trial. Loaded in the browser (2026-11-30). */
export function DirectStudentsClient() {
  const { user: me } = useShell();
  const params = toParams(Object.fromEntries(useSearchParams()), [
    "q",
    "sub",
    "page",
  ]);
  const q = params.get("q") ?? "";
  const sub = params.get("sub") ?? "";
  // Tab counts keep the search (per_page=1 calls; only the total is read).
  const {
    data: students,
    meta: rawMeta,
    gate,
  } = usePageData<DirectStudent[]>(
    "/super/direct-students",
    Object.fromEntries(params),
    "the students",
  );
  const byPlan = useCounts(
    "/super/direct-students",
    params,
    PLAN_TABS.map(([k]) => ({ sub: k })),
  );
  if (gate || !students || !rawMeta) return gate;
  if (!byPlan || !me) return <PageSkeleton />;
  const meta = rawMeta as unknown as PageMeta;
  const [all, trialing, paying, none] = byPlan;
  const href = (next: Record<string, string>) => hrefWith(BASE, params, next);

  return (
    <div className="space-y-6">
      <PageHero
        eyebrow="Bodhira Direct"
        icon="🎒"
        title="Individual students"
        subtitle="Learners on their own, outside an institution. New ones start the same trial as self sign-up; parents can be linked from each student."
        actions={
          <Link href="/app/individual-students/new" className={heroPrimary}>
            + Add student
          </Link>
        }
        stats={[
          {
            label: "Students",
            value: all.toLocaleString("en-IN"),
            hint: q ? "matching the search" : "learning on their own",
          },
          {
            label: "On trial",
            value: trialing.toLocaleString("en-IN"),
            hint: "free trial running",
          },
          {
            label: "Active plans",
            value: paying.toLocaleString("en-IN"),
            hint: "individual plan active",
          },
          {
            label: "No plan",
            value: none.toLocaleString("en-IN"),
            hint: none ? "never subscribed" : "everyone has a plan",
          },
        ]}
        aside={
          all ? (
            <ProgressRing
              value={(paying / all) * 100}
              label="On an active plan"
              size={76}
              color="var(--success)"
            />
          ) : undefined
        }
      />

      <div className="space-y-3 rounded-2xl bg-card p-3 shadow-card ring-1 ring-line">
        <div className="flex flex-wrap items-center gap-2">
          <SearchForm
            action={BASE}
            value={q}
            label="Search students"
            placeholder="Search name, email or phone…"
            keep={{ sub }}
          />
          <Segmented
            label="Plan"
            items={PLAN_TABS.map(([k, label], i) => ({
              key: k || "all",
              href: href({ sub: k }),
              on: sub === k,
              label,
              count: byPlan[i],
            }))}
          />
        </div>
        {(q || sub) && (
          <p className="flex flex-wrap items-center gap-2 px-0.5 text-xs text-ink-3">
            <span>
              <b className="font-semibold tabular-nums text-ink">
                {meta.total}
              </b>{" "}
              {meta.total === 1 ? "student matches" : "students match"}
            </span>
            <Link
              href={BASE}
              className="font-medium text-brand hover:underline"
            >
              Clear filters
            </Link>
          </p>
        )}
      </div>

      <Panel
        flush
        title={
          sub
            ? (PLAN_TABS.find(([k]) => k === sub)?.[1] ?? "Students")
            : "All individual students"
        }
        subtitle={
          meta.last_page > 1
            ? `Page ${meta.current_page} of ${meta.last_page}`
            : "Newest first. Open a student to link parents and see the plan."
        }
      >
        {students.length ? (
          <ul className="divide-y divide-line">
            {students.map((s) => (
              <li
                key={s.id}
                className={`${rowClass} flex-col gap-3 lg:flex-row lg:items-center lg:gap-6`}
              >
                {/* Identity */}
                <div className="flex min-w-0 items-start gap-3 lg:w-[30%] lg:shrink-0">
                  <InstitutionAvatar name={s.name} />
                  <div className="min-w-0 flex-1">
                    <Link href={`${BASE}/${s.id}`} className={rowLinkClass}>
                      {s.name}
                    </Link>
                    <p className="truncate text-xs text-ink-2">
                      {[s.email, s.phone].filter(Boolean).join(" · ") ||
                        s.username || (
                          <span className="text-ink-3">No contact details</span>
                        )}
                    </p>
                    <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                      {s.syllabus ? (
                        <span className="rounded-md bg-page px-1.5 py-0.5 text-[11px] font-medium text-ink-2 ring-1 ring-inset ring-line">
                          {boardLabel(s.syllabus.board)} · Class{" "}
                          {s.syllabus.grade}
                        </span>
                      ) : s.grade ? (
                        <span className="rounded-md bg-page px-1.5 py-0.5 text-[11px] font-medium text-ink-2 ring-1 ring-inset ring-line">
                          Class {s.grade}
                        </span>
                      ) : (
                        <span className="text-[11px] font-medium text-warning">
                          No syllabus chosen
                        </span>
                      )}
                    </div>
                  </div>
                </div>
                {/* Learning */}
                <div className="grid min-w-0 flex-1 grid-cols-2 gap-x-5 gap-y-2 sm:grid-cols-4">
                  <Figure
                    label="Lessons done"
                    value={s.lessons_completed ?? 0}
                  />
                  <div className="min-w-0">
                    <p className="text-[11px] text-ink-3">Test average</p>
                    {s.quiz_avg !== null && s.quiz_avg !== undefined ? (
                      <p className="flex items-center gap-2">
                        <span className="text-sm font-semibold tabular-nums text-ink">
                          {s.quiz_avg}%
                        </span>
                        <span className="h-1.5 w-12 overflow-hidden rounded-full bg-primary-light">
                          <span
                            className={`block h-full rounded-full ${s.quiz_avg >= 60 ? "bg-success" : "bg-warning"}`}
                            style={{ width: `${s.quiz_avg}%` }}
                          />
                        </span>
                      </p>
                    ) : (
                      <p className="text-sm text-ink-3">—</p>
                    )}
                    <p className="text-[10px] text-ink-3">
                      {plural(s.quiz_attempts ?? 0, "test", "tests")}
                    </p>
                  </div>
                  <Figure label="AI questions" value={s.ai_messages ?? 0} />
                  <Figure
                    label="Parents linked"
                    value={s.parents_count ?? 0}
                    warn={!s.parents_count}
                  />
                </div>
                {/* Plan and activity */}
                <div className="flex shrink-0 flex-wrap items-center gap-x-3 gap-y-1 lg:w-56 lg:flex-col lg:items-end lg:text-right">
                  {s.subscription ? (
                    <span className="flex flex-wrap items-center gap-1.5 lg:justify-end">
                      {s.subscription.plan !== "trial" && (
                        <span className="text-xs font-medium capitalize text-ink">
                          {s.subscription.plan.replace(/_/g, " ")}
                        </span>
                      )}
                      <StatusPill tone={subTone(s.subscription.status)}>
                        <span className="capitalize">
                          {s.subscription.status === "trialing"
                            ? "Trial"
                            : s.subscription.status}
                        </span>
                      </StatusPill>
                    </span>
                  ) : (
                    <StatusPill tone="neutral">No plan</StatusPill>
                  )}
                  {s.subscription && <PlanTiming sub={s.subscription} />}
                  <p className="text-[11px] text-ink-3">
                    {s.last_login_at ? (
                      <>
                        Signed in{" "}
                        <b className="font-medium text-ink-2">
                          {ago(s.last_login_at)}
                        </b>
                      </>
                    ) : (
                      "Never signed in"
                    )}
                  </p>
                  <p className="text-[11px] text-ink-3">
                    Added {mjY(s.created_at)}
                  </p>
                  {me.role === "super_admin" && s.status === "active" && (
                    <LoginAsButton id={s.id} name={s.name} back={BASE} />
                  )}
                  {s.status !== "active" && (
                    <StatusPill tone={tone(s.status)}>
                      <span className="capitalize">Account {s.status}</span>
                    </StatusPill>
                  )}
                </div>
                <span className="absolute right-4 top-4 lg:static">
                  {ARROW}
                </span>
              </li>
            ))}
          </ul>
        ) : q || sub ? (
          <EmptyState
            icon="🔍"
            title="No students match"
            hint="Try another plan filter or search."
            action={
              <Link
                href={BASE}
                className="text-sm font-medium text-brand hover:underline"
              >
                Show all students
              </Link>
            }
          />
        ) : (
          <EmptyState
            icon="🎒"
            title="No individual students yet"
            hint="Add one here, or they sign up themselves from the website."
            action={
              <Link href="/app/individual-students/new" className={heroPrimary}>
                + Add student
              </Link>
            }
          />
        )}
      </Panel>
      {meta.last_page > 1 && (
        <Pagination
          base={BASE}
          params={params}
          page={meta.current_page}
          lastPage={meta.last_page}
          perPage={meta.per_page}
          total={meta.total}
        />
      )}
    </div>
  );
}

function Figure({
  label,
  value,
  warn = false,
}: {
  label: string;
  value: number;
  warn?: boolean;
}) {
  return (
    <div className="min-w-0">
      <p className="text-[11px] text-ink-3">{label}</p>
      <p
        className={`text-sm font-semibold tabular-nums ${warn ? "text-warning" : "text-ink"}`}
      >
        {value.toLocaleString("en-IN")}
      </p>
    </div>
  );
}
