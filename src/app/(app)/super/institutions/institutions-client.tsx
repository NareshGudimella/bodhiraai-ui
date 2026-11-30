"use client";

import Link from "next/link";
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
import { ProgressRing } from "@/components/charts/ProgressRing";
import { TableCard } from "@/components/ui";
import {
  Expiry,
  InstitutionAvatar,
  PlanBadge,
  SETUP,
  SeatBar,
  SetupMeter,
  ago,
  setupSteps,
} from "./institution-parts";
import { useSearchParams } from "next/navigation";
import { PageSkeleton, usePageData } from "@/components/browser-page";
import { useShell } from "@/components/client-shell";
import { Pagination, toParams } from "@/components/list-tools";
import type { PageMeta } from "@/lib/admin-api";
import type { SchoolRow } from "@/lib/super-api";
import { tone } from "../format";
import { DirectBadge } from "./direct-badge";
import { PLAN_KEYS, useCounts } from "../browser-kit";
import { ARROW, SearchForm, cap, hrefWith, plural } from "./list-parts";

const STATUSES = ["active", "inactive", "suspended"] as const;
const BASE = "/app/institutions";

/** 2026-11-30: loaded in the browser (not in legacy). */
export function InstitutionsClient() {
  const { user: me } = useShell();
  const params = toParams(Object.fromEntries(useSearchParams()), [
    "q",
    "status",
    "plan",
    "page",
    "view",
  ]);
  // ?view=table: dense data grid; the default list is easier to scan. Page-side only (not an API param).
  const view = params.get("view") === "table" ? "table" : "list";
  const apiParams = new URLSearchParams(params);
  apiParams.delete("view");
  const money = me?.role !== "sales"; // Sales never sees plans or expiry (not in legacy)
  if (me && !money) params.delete("plan");
  const status = params.get("status") ?? "";
  const plan = params.get("plan") ?? "";
  const q = params.get("q") ?? "";
  // Counts for the tabs: each keeps the other filters (per_page=1 calls; only `meta.total` is read).
  const {
    data: schools,
    meta: rawMeta,
    gate,
  } = usePageData<SchoolRow[]>(
    me ? "/super/schools" : null,
    Object.fromEntries(apiParams),
    "the institutions",
  );
  const counts = useCounts(
    "/super/schools",
    apiParams,
    me
      ? [
          ...["", ...STATUSES].map((s) => ({ status: s })),
          ...(money ? ["", ...PLAN_KEYS].map((p) => ({ plan: p })) : []),
        ]
      : [],
  );
  if (gate || !schools || !rawMeta) return gate ?? <PageSkeleton />;
  if (!counts) return <PageSkeleton />;
  const meta = rawMeta as unknown as PageMeta;
  const byStatus = counts.slice(0, 1 + STATUSES.length);
  const byPlan = money ? counts.slice(1 + STATUSES.length) : null;
  const [all, active, inactive, suspended] = byStatus;
  const paid = byPlan ? byPlan.slice(2).reduce((a, b) => a + b, 0) : 0;
  const href = (next: Record<string, string>) => hrefWith(BASE, params, next);
  const filtered = !!(q || status || plan);
  // Setup share only when every institution is on this page (otherwise it would describe one page).
  const onePage = !filtered && meta.last_page <= 1 && schools.length > 0;
  // Bodhira Direct has no admins or classes by design, so it isn't judged on setup.
  const judged = schools.filter((x) => !x.is_direct);
  const setUp = judged.filter((x) => setupSteps(x) === SETUP.length).length;

  return (
    <div className="space-y-6">
      <PageHero
        eyebrow="Platform"
        title="Institutions"
        subtitle={
          money
            ? "Every school and coaching centre on Bodhira, with its plan, seats and status."
            : "Every school and coaching centre on Bodhira, with its users, classes and status."
        }
        actions={
          <Link href="/app/institutions/new" className={heroPrimary}>
            + Add institution
          </Link>
        }
        stats={[
          {
            label: "Institutions",
            value: all.toLocaleString("en-IN"),
            hint: q || plan ? "matching the search" : "on the platform",
          },
          {
            label: "Active",
            value: active.toLocaleString("en-IN"),
            hint: all
              ? `${Math.round((active / all) * 100)}% of all`
              : "none yet",
          },
          {
            label: "Inactive",
            value: inactive.toLocaleString("en-IN"),
            hint: suspended
              ? `${plural(suspended, "suspended")} too`
              : "none suspended",
          },
          ...(byPlan
            ? [
                {
                  label: "Paid plans",
                  value: paid.toLocaleString("en-IN"),
                  hint: PLAN_KEYS.slice(1)
                    .map((p, i) => `${byPlan[i + 2]} ${p}`)
                    .join(" · "),
                },
              ]
            : []),
        ]}
        aside={
          onePage && judged.length ? (
            <ProgressRing
              value={(setUp / judged.length) * 100}
              label="Institutions fully set up"
              caption={`${setUp} of ${judged.length} fully set up`}
              size={76}
            />
          ) : undefined
        }
      />

      <div className="space-y-3 rounded-2xl bg-card p-3 shadow-card ring-1 ring-line">
        <div className="flex flex-wrap items-center gap-2">
          <SearchForm
            action={BASE}
            value={q}
            label="Search institutions"
            placeholder="Search name, code or email…"
            keep={{ status, plan, view: view === "table" ? "table" : "" }}
          />
          <Segmented
            label="View"
            items={(["list", "table"] as const).map((v) => ({
              key: v,
              href: href({ view: v === "table" ? "table" : "" }),
              on: view === v,
              label: v === "list" ? "List" : "Table",
            }))}
          />
        </div>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
          <span className="flex flex-wrap items-center gap-2">
            <span className="text-[11px] font-semibold uppercase tracking-wide text-ink-3">
              Status
            </span>
            <Segmented
              label="Status"
              items={["", ...STATUSES].map((st, i) => ({
                key: st || "all",
                href: href({ status: st }),
                on: status === st,
                label: st ? cap(st) : "All",
                count: byStatus[i],
              }))}
            />
          </span>
          {byPlan && (
            <span className="flex flex-wrap items-center gap-2">
              <span className="text-[11px] font-semibold uppercase tracking-wide text-ink-3">
                Plan
              </span>
              <Segmented
                label="Plan"
                items={["", ...PLAN_KEYS].map((p, i) => ({
                  key: p || "all",
                  href: href({ plan: p }),
                  on: plan === p,
                  label: p ? cap(p) : "Any",
                  count: byPlan[i],
                }))}
              />
            </span>
          )}
          <span className="ml-auto flex items-center gap-2 text-xs text-ink-3">
            <span>
              <b className="font-semibold tabular-nums text-ink">
                {meta.total.toLocaleString("en-IN")}
              </b>{" "}
              {filtered ? "match" : "in total"}
            </span>
            {filtered && (
              <Link
                href={view === "table" ? `${BASE}?view=table` : BASE}
                className="font-medium text-brand hover:underline"
              >
                Clear filters
              </Link>
            )}
          </span>
        </div>
      </div>

      {schools.length && view === "table" ? (
        <TableCard>
          <table className="data-table">
            <thead>
              <tr>
                <th scope="col">Institution</th>
                <th scope="col">Location</th>
                {money && <th scope="col">Plan</th>}
                <th scope="col" className="num">
                  Students
                </th>
                <th scope="col" className="num">
                  Teachers
                </th>
                <th scope="col" className="num">
                  Parents
                </th>
                <th scope="col" className="num">
                  Classes
                </th>
                <th scope="col" className="num">
                  Admins
                </th>
                <th scope="col" className="num">
                  Syllabuses
                </th>
                <th scope="col">Setup</th>
                <th scope="col">Last sign-in</th>
                <th scope="col">Status</th>
              </tr>
            </thead>
            <tbody>
              {schools.map((x) => (
                <tr key={x.id}>
                  <td>
                    <Link
                      href={`${BASE}/${x.slug ?? x.id}`}
                      className="flex items-center gap-2.5 font-medium hover:underline"
                    >
                      <InstitutionAvatar name={x.name} size="sm" />
                      <span className="min-w-0">
                        <span className="block truncate">{x.name}</span>
                        <span className="block text-xs font-normal text-ink-3">
                          {x.code}
                        </span>
                      </span>
                    </Link>
                  </td>
                  <td className="whitespace-nowrap">
                    {[x.city, x.state].filter(Boolean).join(", ") || (
                      <span className="text-ink-3">—</span>
                    )}
                  </td>
                  {money && (
                    <td className="whitespace-nowrap">
                      {x.plan ? (
                        <span className="flex flex-col items-start gap-0.5">
                          <PlanBadge plan={x.plan} />
                          {x.plan_expires_at && (
                            <span className="text-xs">
                              <Expiry date={x.plan_expires_at} />
                            </span>
                          )}
                        </span>
                      ) : (
                        "—"
                      )}
                    </td>
                  )}
                  <td
                    className={`num whitespace-nowrap ${x.students_count ? "" : "text-warning"}`}
                  >
                    {x.students_count ?? 0}
                    {money && x.max_students && !x.is_direct ? (
                      <span className="text-ink-3"> / {x.max_students}</span>
                    ) : null}
                  </td>
                  <td
                    className={`num whitespace-nowrap ${x.teachers_count || x.is_direct ? "" : "text-warning"}`}
                  >
                    {x.teachers_count ?? 0}
                    {money && x.max_teachers && !x.is_direct ? (
                      <span className="text-ink-3"> / {x.max_teachers}</span>
                    ) : null}
                  </td>
                  <td className="num">{x.parents_count ?? 0}</td>
                  <td
                    className={`num ${x.classes_count || x.is_direct ? "" : "text-warning"}`}
                  >
                    {x.classes_count}
                  </td>
                  <td
                    className={`num ${x.admins_count || x.is_direct ? "" : "text-warning"}`}
                  >
                    {x.admins_count ?? 0}
                  </td>
                  <td
                    className={`num ${x.syllabi_count || x.is_direct ? "" : "text-warning"}`}
                  >
                    {x.syllabi_count ?? 0}
                  </td>
                  <td>
                    {x.is_direct ? (
                      <span className="text-xs text-ink-3">
                        Individual learners
                      </span>
                    ) : (
                      <SetupMeter s={x} />
                    )}
                  </td>
                  <td className="whitespace-nowrap text-xs">
                    {ago(x.last_active_at) ?? (
                      <span className="text-ink-3">Never</span>
                    )}
                  </td>
                  <td>
                    <StatusPill tone={tone(x.status)}>
                      <span className="capitalize">{x.status}</span>
                    </StatusPill>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </TableCard>
      ) : (
        <Panel
          flush
          title={status ? `${cap(status)} institutions` : "All institutions"}
          subtitle={
            meta.last_page > 1
              ? `Page ${meta.current_page} of ${meta.last_page}`
              : money
                ? "Open an institution for its plan, admins and branches."
                : "Open an institution for its details, admins and branches."
          }
        >
          {schools.length ? (
            <ul className="divide-y divide-line">
              {schools.map((x) => (
                <li
                  key={x.id}
                  className={`${rowClass} flex-col gap-3 lg:flex-row lg:items-center lg:gap-6`}
                >
                  {/* Identity */}
                  <div className="flex min-w-0 items-start gap-3 lg:w-[30%] lg:shrink-0">
                    <InstitutionAvatar name={x.name} />
                    <div className="min-w-0 flex-1">
                      <p className="flex flex-wrap items-center gap-2">
                        <Link
                          href={`${BASE}/${x.slug ?? x.id}`}
                          className={rowLinkClass}
                        >
                          {x.name}
                        </Link>
                        {x.is_direct && <DirectBadge />}
                      </p>
                      <p className="truncate text-xs text-ink-3">
                        <span className="font-mono">{x.code}</span>
                        {[x.city, x.state, x.country].some(Boolean)
                          ? ` · ${[x.city, x.state, x.country].filter(Boolean).join(", ")}`
                          : ""}
                      </p>
                      <p className="truncate text-xs text-ink-2">
                        {[x.email, x.phone].filter(Boolean).join(" · ") || (
                          <span className="text-ink-3">No contact details</span>
                        )}
                      </p>
                      <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                        {money && x.plan && <PlanBadge plan={x.plan} />}
                        {money && x.plan_expires_at && (
                          <span className="text-[11px]">
                            <Expiry date={x.plan_expires_at} />
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                  {/* People and setup */}
                  <div className="grid min-w-0 flex-1 grid-cols-2 gap-x-5 gap-y-2.5 sm:grid-cols-4">
                    <SeatBar
                      label="Students"
                      used={x.students_count ?? 0}
                      max={x.is_direct ? undefined : x.max_students}
                    />
                    <SeatBar
                      label="Teachers"
                      used={x.teachers_count ?? 0}
                      max={x.is_direct ? undefined : x.max_teachers}
                    />
                    <Metric label="Parents" value={x.parents_count ?? 0} />
                    <Metric
                      label="Classes"
                      value={x.classes_count}
                      warn={!x.is_direct && x.classes_count === 0}
                    />
                    <Metric
                      label="Admins"
                      value={x.admins_count ?? 0}
                      warn={!x.is_direct && !x.admins_count}
                    />
                    <Metric
                      label="Syllabuses"
                      value={x.syllabi_count ?? 0}
                      warn={!x.is_direct && !x.syllabi_count}
                    />
                    {!x.is_direct && (
                      <Metric
                        label="Branches"
                        value={x.branches_count ?? 0}
                        suffix={
                          money && x.max_branches ? ` / ${x.max_branches}` : ""
                        }
                      />
                    )}
                  </div>
                  {/* Status and activity */}
                  <div className="flex shrink-0 flex-wrap items-center gap-3 lg:w-52 lg:flex-col lg:flex-nowrap lg:items-end lg:gap-1.5 lg:text-right">
                    <StatusPill tone={tone(x.status)}>
                      <span className="capitalize">{x.status}</span>
                    </StatusPill>
                    {!x.is_direct && <SetupMeter s={x} />}
                    <p className="text-[11px] text-ink-3">
                      {x.last_active_at ? (
                        <>
                          Last sign-in{" "}
                          <b className="font-medium text-ink-2">
                            {ago(x.last_active_at)}
                          </b>
                        </>
                      ) : (
                        "No sign-ins yet"
                      )}
                    </p>
                    <p className="hidden text-[11px] text-ink-3 lg:block">
                      Added{" "}
                      {x.created_at
                        ? new Date(x.created_at).toLocaleDateString("en-IN", {
                            day: "numeric",
                            month: "short",
                            year: "numeric",
                            timeZone: "Asia/Kolkata",
                          })
                        : "—"}
                      {x.created_by_name ? ` by ${x.created_by_name}` : ""}
                    </p>
                  </div>
                  <span className="absolute right-4 top-4 lg:static">
                    {ARROW}
                  </span>
                </li>
              ))}
            </ul>
          ) : filtered ? (
            <EmptyState
              icon="🔍"
              title="No institutions match these filters"
              hint="Try another status, plan or search."
              action={
                <Link
                  href={BASE}
                  className="text-sm font-medium text-brand hover:underline"
                >
                  Show all institutions
                </Link>
              }
            />
          ) : (
            <EmptyState
              icon="🏫"
              title="No institutions yet"
              hint="Add the first school to start onboarding teachers and students."
              action={
                <Link href="/app/institutions/new" className={heroPrimary}>
                  + Add institution
                </Link>
              }
            />
          )}
        </Panel>
      )}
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

/** A labelled count in a row's figures grid; amber when it marks missing setup. */
function Metric({
  label,
  value,
  warn = false,
  suffix = "",
}: {
  label: string;
  value: number;
  warn?: boolean;
  suffix?: string;
}) {
  return (
    <div className="min-w-0">
      <p className="text-[11px] text-ink-3">{label}</p>
      <p
        className={`text-sm font-semibold tabular-nums ${warn ? "text-warning" : "text-ink"}`}
      >
        {value.toLocaleString("en-IN")}
        {suffix && <span className="font-normal text-ink-3">{suffix}</span>}
      </p>
    </div>
  );
}
