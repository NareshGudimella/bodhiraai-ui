"use client";

import Form from "next/form";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { Avatar } from "@/components/avatar";
import { inputClass } from "@/components/form";
import {
  EmptyState,
  PageHero,
  Segmented,
  StatusPill,
  heroPrimary,
  heroSecondary,
} from "@/components/kit";
import { Pagination, SearchField, toParams } from "@/components/list-tools";
import { Select } from "@/components/select";
import { secondaryButtonClass } from "@/components/ui";
import {
  LoadFailed,
  PageSkeleton,
  usePaywallOn402,
} from "@/components/browser-page";
import { useShell } from "@/components/client-shell";
import type { AdminUserRow, PageMeta } from "@/lib/admin-api";
import { BrowserApiError, browserApi } from "@/lib/browser-api";
import { ROLE_LABELS, homeFor, type Role } from "@/lib/roles";
import type { Branch } from "@/lib/super-api";
import { DeleteButton } from "@/components/delete-button";
import { deleteUser } from "@/lib/admin-actions";
import { useBrowserData } from "@/lib/use-browser-data";
import { SECTIONS, personHref, type Section } from "@/lib/people";
import { academicYears, currentAcademicYear } from "@/lib/academic-year";
import { LoginAsButton } from "@/components/login-as-button";
import { plural } from "../admin-kit";
import { InviteActions, inviteSentText } from "./invite";
import { ResetPasswordButton } from "@/components/reset-password";

/** not in legacy (2026-11-29): quick filters by account status and last sign-in. */
const VIEWS: { key: string; label: string; params: Record<string, string> }[] =
  [
    { key: "", label: "Everyone", params: {} },
    {
      key: "active_7d",
      label: "Active this week",
      params: { activity: "active_7d" },
    },
    {
      key: "inactive_30d",
      label: "Away 30+ days",
      params: { activity: "inactive_30d" },
    },
    { key: "never", label: "Never signed in", params: { activity: "never" } },
    { key: "inactive", label: "Not active", params: { status: "inactive" } },
  ];
const SORTS: [string, string][] = [
  ["", "Name A–Z"],
  ["newest", "Newest first"],
  ["last_active", "Recently active"],
];

const STATUS: Record<string, string> = {
  active: "Active",
  inactive: "Inactive",
  blocked: "Blocked",
  on_hold: "On hold",
  invited: "Invited", // not in legacy (2026-12-05): a student who has not opened the invite link yet
};

const DAY = 86_400_000;
/** "Today", "3 days ago", "12 Mar 2026"; module-level so render stays pure. */
function since(iso: string | null | undefined): string | null {
  if (!iso) return null;
  const days = Math.floor((Date.now() - new Date(iso).getTime()) / DAY);
  if (days < 1) return "Today";
  if (days === 1) return "Yesterday";
  if (days < 30) return `${days} days ago`;
  return new Intl.DateTimeFormat("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "Asia/Kolkata",
  }).format(new Date(iso));
}
const recent = (iso: string | null | undefined) =>
  !!iso && Date.now() - new Date(iso).getTime() < 7 * DAY;

/**
 * not in legacy (2026-11-29): one section of people (Students, Teachers, Parents, Admins &
 * managers), each with its own columns and filters. Was one Users page with role tabs.
 * 2026-11-30: loaded in the browser straight from the API, not by the web server.
 */
export function PeopleList({ section }: { section: Section }) {
  const router = useRouter();
  const spObj = useSearchParams();
  const searchParams: Record<string, string> = Object.fromEntries(spObj);
  const { user: me } = useShell();
  const sec = SECTIONS[section];
  const params = toParams(searchParams, [
    "role",
    "q",
    "branch_id",
    "page",
    "status",
    "activity",
    "sort",
    "class_id",
    "link",
  ]);
  // Admins & managers: two roles, one tab each (the API filters on one role).
  const role =
    section === "admins"
      ? params.get("role") === "branch_manager"
        ? "branch_manager"
        : "admin"
      : sec.roles[0];
  params.set("role", role);
  const q = params.get("q") ?? "";
  const branchId = params.get("branch_id") ?? "";
  const sort = params.get("sort") ?? "";
  const classId = params.get("class_id") ?? "";
  const view =
    params.get("status") === "inactive"
      ? "inactive"
      : params.get("link") === "none"
        ? "unlinked"
        : (params.get("activity") ?? "");
  // not in legacy (2026-11-29): students by academic year, the current one unless chosen
  // (`?year=2025-26`, or `all`). "Not in a class" has no year, so it ignores the filter.
  const years = academicYears();
  const yearParam =
    section === "students" &&
    typeof searchParams.year === "string" &&
    (searchParams.year === "all" || years.includes(searchParams.year))
      ? searchParams.year
      : "";
  const year =
    section === "students"
      ? yearParam === "all"
        ? ""
        : yearParam || currentAcademicYear()
      : "";
  const apiYear = classId === "none" ? "" : year;
  if (apiYear) params.set("academic_year", apiYear);
  const base = {
    ...(q && { q }),
    ...(branchId && { branch_id: branchId }),
    ...(classId && { class_id: classId }),
    ...(yearParam && { year: yearParam }),
  };
  // Chip counts: the same list query with one row each; only `meta.total` is read.
  const countParams = (extra: Record<string, string>) => {
    const p = new URLSearchParams({ ...base, ...extra, per_page: "1" });
    p.delete("year");
    if (apiYear) p.set("academic_year", apiYear);
    return Object.fromEntries(p);
  };
  const views = [
    ...VIEWS.slice(0, 4),
    ...(section === "students"
      ? [
          {
            key: "unlinked",
            label: "No parent linked",
            params: { link: "none" },
          },
        ]
      : section === "parents"
        ? [
            {
              key: "unlinked",
              label: "No child linked",
              params: { link: "none" },
            },
          ]
        : []),
    VIEWS[4],
  ];
  const viewParams = views.find((v) => v.key === view)?.params ?? {};
  const countQueries = [
    ...views.map((v) => countParams({ role, ...v.params })),
    ...(section === "admins"
      ? ["admin", "branch_manager"].map((r) =>
          countParams({ role: r, ...viewParams }),
        )
      : []),
  ];
  const countsKey = JSON.stringify(countQueries);

  const blocked = section === "admins" && !!me && me.role !== "admin"; // branch managers have no admins section
  const {
    data: users,
    meta: rawMeta,
    error,
    loading,
    reload,
  } = useBrowserData<AdminUserRow[]>(
    blocked ? null : "/admin/users",
    Object.fromEntries(params),
  );
  const isAdmin = me?.role === "admin";
  // Seats (admin only), the branches (choices, and "login as"), the class filter: a failure just hides them.
  const { data: seats, loading: seatsLoading } = useBrowserData<{
    students_used: number;
    students_max: number;
    teachers_used: number;
    teachers_max: number;
  } | null>(isAdmin ? "/admin/users/seats" : null);
  const { data: branchData, loading: branchesLoading } = useBrowserData<{
    branches: Branch[];
    login_as?: boolean;
  }>(isAdmin ? "/admin/branches" : null);
  const { data: classOptions, loading: classesLoading } = useBrowserData<
    { id: number; label: string; academic_year: string | null }[]
  >(section === "students" ? "/admin/classes" : null);
  const [counts, setCounts] = useState<{
    key: string;
    totals: (number | undefined)[];
  } | null>(null);
  const [tick, setTick] = useState(0);
  const [toggleError, setToggleError] = useState<string | null>(null);
  useEffect(() => {
    if (blocked) return;
    let stale = false;
    void Promise.all(
      JSON.parse(countsKey).map((query: Record<string, string>) =>
        browserApi<unknown>("/admin/users", { query }).then(
          (x) => (x.meta as PageMeta | null)?.total,
          () => undefined,
        ),
      ),
    ).then((totals) => {
      if (!stale) setCounts({ key: countsKey, totals });
    });
    return () => {
      stale = true;
    };
  }, [countsKey, tick, blocked]);
  useEffect(() => {
    if (blocked && me) router.replace(homeFor(me.role));
  }, [blocked, me, router]);
  usePaywallOn402(error);
  if (
    blocked ||
    loading ||
    !me ||
    !counts ||
    counts.key !== countsKey ||
    (isAdmin && (seatsLoading || branchesLoading)) ||
    classesLoading
  )
    return <PageSkeleton label={`Loading ${sec.title.toLowerCase()}`} />;
  if (error || !users || !rawMeta)
    return (
      <LoadFailed
        error={error}
        what={sec.title.toLowerCase()}
        icon="🔎"
        reload={() => void reload()}
      />
    );
  const meta = rawMeta as unknown as PageMeta;
  const branches = branchData?.branches ?? [];
  const classes = classOptions ?? [];
  const viewCounts = counts.totals;
  const roleTabs = section === "admins" ? viewCounts.slice(views.length) : null;
  const loginAs = section === "admins" && isAdmin && !!branchData?.login_as;
  const refresh = () => {
    void reload();
    setTick((t) => t + 1);
  };
  const toggle = async (id: number) => {
    setToggleError(null);
    try {
      await browserApi(`/admin/users/${id}/toggle`, { method: "POST" });
      refresh();
    } catch (e) {
      setToggleError(
        e instanceof BrowserApiError
          ? e.message
          : "Something went wrong. Try again.",
      );
    }
  };
  const viewCount = (k: string) =>
    viewCounts[views.findIndex((v) => v.key === k)];
  const href = (next: Record<string, string>) => {
    const p = new URLSearchParams({
      ...(section === "admins" && { role }),
      ...base,
      ...viewParams,
      ...(sort && { sort }),
      ...next,
    });
    for (const [k, v] of [...p]) if (!v) p.delete(k);
    return `${sec.path}${p.size ? `?${p}` : ""}`;
  };
  const viewHref = (v: (typeof views)[number]) => {
    const p = new URLSearchParams({
      ...(section === "admins" && { role }),
      ...base,
      ...(sort && { sort }),
      ...v.params,
    });
    return `${sec.path}${p.size ? `?${p}` : ""}`;
  };
  const pageParams = new URLSearchParams(params);
  pageParams.delete("academic_year");
  if (yearParam) pageParams.set("year", yearParam);
  const who = {
    one:
      role === "branch_manager"
        ? "branch manager"
        : role === "admin"
          ? "institution admin"
          : sec.one,
    many:
      role === "branch_manager"
        ? "branch managers"
        : role === "admin"
          ? "institution admins"
          : sec.many,
  };
  const addHref = `${sec.path}/new${section === "admins" ? `?role=${role}` : ""}`;
  const title = sec.title;
  const filtered = !!(q || branchId || view || classId);
  const everyone = viewCount("") ?? 0;
  const pct = (n: number | undefined) =>
    everyone && n !== undefined ? Math.round((n / everyone) * 100) : 0;
  const showBranch = branches.length > 0;

  return (
    <div className="space-y-6">
      <PageHero
        eyebrow="People"
        title={title}
        subtitle={
          role === "student"
            ? "Every learner in your institution: classes, progress, parents and when they last signed in."
            : role === "teacher"
              ? "Your teaching staff, the classes and subjects they teach, and their activity."
              : role === "parent"
                ? "Parents and guardians, and the children linked to them."
                : "Institution admins run the whole institution; branch managers run one branch."
        }
        icon={sec.icon}
        chips={
          section === "students"
            ? [
                {
                  label: year ? `Academic year ${year}` : "All academic years",
                  tone: "brand" as const,
                },
              ]
            : undefined
        }
        actions={
          <>
            {role === "student" && (
              <Link href="/app/analytics" className={heroSecondary}>
                Analytics
              </Link>
            )}
            {role === "student" && (
              <Link href="/app/students/import" className={heroSecondary}>
                📥 Import
              </Link>
            )}
            <Link href={addHref} className={heroPrimary}>
              + Add {who.one}
            </Link>
          </>
        }
        stats={[
          role === "student" && seats
            ? {
                label: "Students",
                value: seats.students_used.toLocaleString("en-IN"),
                hint: `of ${seats.students_max.toLocaleString("en-IN")} seats`,
              }
            : role === "teacher" && seats
              ? {
                  label: "Teachers",
                  value: seats.teachers_used.toLocaleString("en-IN"),
                  hint: `of ${seats.teachers_max.toLocaleString("en-IN")} seats`,
                }
              : {
                  label: who.many[0].toUpperCase() + who.many.slice(1),
                  value: everyone.toLocaleString("en-IN"),
                  hint: filtered ? "matching the search" : "accounts",
                },
          {
            label: "Active this week",
            value: `${pct(viewCount("active_7d"))}%`,
            hint: `${viewCount("active_7d") ?? 0} signed in`,
          },
          {
            label: "Never signed in",
            value: viewCount("never") ?? "—",
            hint: viewCount("never")
              ? "share their login details"
              : "everyone has signed in",
          },
          {
            label: "Not active",
            value: viewCount("inactive") ?? "—",
            hint: "deactivated, blocked or on hold",
          },
        ]}
      />

      <div className="space-y-3 rounded-2xl bg-card p-3 shadow-card ring-1 ring-line">
        <Form
          action={sec.path}
          role="search"
          className="flex flex-wrap items-center gap-2"
        >
          {section === "admins" && (
            <input type="hidden" name="role" value={role} />
          )}
          {Object.entries(viewParams).map(([k, v]) => (
            <input key={k} type="hidden" name={k} value={v} />
          ))}
          <span className="min-w-60 flex-1">
            <SearchField
              value={q}
              placeholder="Name, email or phone"
              label="Search people"
              clearHref={href({ q: "", page: "" })}
            />
          </span>
          {showBranch && (
            <span className="w-44">
              <Select
                name="branch_id"
                defaultValue={branchId}
                aria-label="Branch"
                className={`${inputClass} py-1.5 text-sm`}
              >
                <option value="">All branches</option>
                {branches.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name}
                  </option>
                ))}
              </Select>
            </span>
          )}
          <span className="w-44">
            <Select
              name="sort"
              defaultValue={sort}
              aria-label="Sort"
              className={`${inputClass} py-1.5 text-sm`}
            >
              {SORTS.map(([v, l]) => (
                <option key={v} value={v}>
                  {l}
                </option>
              ))}
            </Select>
          </span>
          {section === "students" && (
            <span className="w-48">
              <Select
                name="year"
                defaultValue={yearParam || currentAcademicYear()}
                aria-label="Academic year"
                className={`${inputClass} py-1.5 text-sm`}
              >
                {years.map((y) => (
                  <option key={y} value={y}>
                    {y}
                    {y === currentAcademicYear() ? " (current)" : ""}
                  </option>
                ))}
                <option value="all">All years</option>
              </Select>
            </span>
          )}
          {section === "students" && classes.length > 0 && (
            <span className="w-44">
              <Select
                name="class_id"
                defaultValue={classId}
                aria-label="Class"
                className={`${inputClass} py-1.5 text-sm`}
              >
                <option value="">All classes</option>
                {classes
                  .filter((c) => !year || c.academic_year === year)
                  .map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.label}
                    </option>
                  ))}
                <option value="none">Not in a class</option>
              </Select>
            </span>
          )}
          <button className={`${secondaryButtonClass} py-1.5`}>Apply</button>
        </Form>
        {roleTabs && (
          <div className="flex overflow-x-auto">
            <Segmented
              label="Role"
              items={(
                [
                  ["admin", "Institution admins"],
                  ["branch_manager", "Branch managers"],
                ] as const
              ).map(([v, label], i) => ({
                key: v,
                href: href({ role: v, page: "" }),
                on: role === v,
                label,
                count: roleTabs[i],
              }))}
            />
          </div>
        )}
        <div
          className="flex flex-wrap items-center gap-1.5 border-t border-line pt-3"
          role="list"
          aria-label="Quick filters"
        >
          {views.map((v) => {
            const on = view === v.key;
            return (
              <Link
                key={v.key || "all"}
                role="listitem"
                href={viewHref(v)}
                aria-current={on ? "true" : undefined}
                className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium ring-1 ring-inset transition ${on ? "bg-ink text-card ring-ink" : "bg-card text-ink-2 ring-line hover:bg-page hover:text-ink"}`}
              >
                {v.label}
                <span
                  className={`tabular-nums ${on ? "text-card/70" : "text-ink-3"}`}
                >
                  {viewCount(v.key) ?? ""}
                </span>
              </Link>
            );
          })}
          {(q || branchId || classId) && (
            <Link
              href={href({ q: "", branch_id: "", class_id: "", page: "" })}
              className="ml-auto text-xs font-medium text-brand hover:underline"
            >
              Clear search
            </Link>
          )}
        </div>
      </div>

      {toggleError && (
        <p
          role="alert"
          className="rounded-lg bg-danger-light px-3 py-2 text-sm font-medium text-danger ring-1 ring-inset ring-danger/25"
        >
          {toggleError}
        </p>
      )}

      <section
        aria-label={title}
        className="overflow-hidden rounded-2xl bg-card shadow-card ring-1 ring-line"
      >
        <header className="flex flex-wrap items-baseline justify-between gap-2 border-b border-line px-5 py-3.5">
          <h2 className="text-[15px] font-semibold text-ink">{title}</h2>
          {meta.total > 0 && (
            <p className="text-xs text-ink-3">
              {plural(meta.total, who.one, who.many)}
              {filtered && " match"}
            </p>
          )}
        </header>
        {users.length ? (
          <div className="overflow-x-auto">
            <table className="data-table min-w-3xl">
              <thead>
                <tr>
                  <th>Name</th>
                  {role === "student" ? (
                    <>
                      <th>Classes</th>
                      <th>Progress</th>
                      <th>Parents</th>
                    </>
                  ) : role === "teacher" ? (
                    <>
                      <th>Teaching</th>
                    </>
                  ) : role === "parent" ? (
                    <>
                      <th>Children</th>
                    </>
                  ) : (
                    <th>Role</th>
                  )}
                  {showBranch && <th>Branch</th>}
                  <th>Last sign-in</th>
                  <th>Status</th>
                  <th>
                    <span className="sr-only">Actions</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {users.map((u) => (
                  <UserRow
                    key={u.id}
                    u={u}
                    role={role}
                    showBranch={showBranch}
                    loginAs={loginAs}
                    back={href({})}
                    onToggle={() => void toggle(u.id)}
                    onDeleted={refresh}
                  />
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <EmptyState
            icon="🔎"
            title={filtered ? `No ${who.many} match` : `No ${who.many} yet`}
            hint={
              filtered
                ? "Try another filter or clear the search."
                : `Add your first ${who.one}.`
            }
            action={
              filtered ? (
                <Link
                  href={
                    section === "admins" ? `${sec.path}?role=${role}` : sec.path
                  }
                  className={secondaryButtonClass}
                >
                  Clear filters
                </Link>
              ) : (
                <Link href={addHref} className={heroPrimary}>
                  + Add {who.one}
                </Link>
              )
            }
          />
        )}
      </section>
      {meta.last_page > 1 && (
        <Pagination
          base={sec.path}
          params={pageParams}
          page={meta.current_page}
          lastPage={meta.last_page}
          perPage={meta.per_page}
          total={meta.total}
        />
      )}
    </div>
  );
}

function UserRow({
  u,
  role,
  showBranch,
  loginAs,
  back,
  onToggle,
  onDeleted,
}: {
  onDeleted: () => void;
  u: AdminUserRow;
  role: string;
  showBranch: boolean;
  loginAs: boolean;
  back: string;
  onToggle: () => void;
}) {
  const href = personHref(u.role, u.public_id ?? u.id);
  const last = since(u.last_login_at);
  return (
    <tr className="group">
      <td>
        <div className="flex min-w-52 items-center gap-3">
          <Avatar name={u.name} src={u.avatar} size={36} />
          <div className="min-w-0">
            <Link
              href={href}
              className="block truncate font-medium text-ink hover:underline"
            >
              {u.name}
            </Link>
            <p className="truncate text-xs text-ink-3">
              {u.email ?? u.phone ?? "No contact details"}
              {u.grade && u.role === "student" && <> · Grade {u.grade}</>}
            </p>
          </div>
        </div>
      </td>
      {role === "student" ? (
        <>
          <td>
            {u.classes?.length ? (
              <div className="flex flex-wrap gap-1">
                {u.classes.slice(0, 2).map((c) => (
                  <Link
                    key={c.id}
                    href={`/app/classes/${c.slug ?? c.id}`}
                    title={
                      c.academic_year
                        ? `${c.label} · ${c.academic_year}`
                        : c.label
                    }
                    className="rounded-md bg-page px-1.5 py-0.5 text-xs text-ink-2 ring-1 ring-inset ring-line hover:text-ink"
                  >
                    {c.label.replace(/^Grade /, "")}
                  </Link>
                ))}
                {u.classes.length > 2 && (
                  <span className="text-xs text-ink-3">
                    +{u.classes.length - 2}
                  </span>
                )}
              </div>
            ) : (
              <span className="whitespace-nowrap text-xs font-medium text-warning">
                Not in a class
              </span>
            )}
          </td>
          <td>
            <div className="w-36 space-y-1">
              <div className="flex justify-between text-xs">
                <span className="text-ink-3">
                  {plural(u.lessons_completed ?? 0, "lesson")}
                </span>
                <span className="font-medium tabular-nums text-ink">
                  {u.avg_quiz_percent ?? "–"}
                  {u.avg_quiz_percent != null && "%"}
                </span>
              </div>
              <div
                className="h-1.5 overflow-hidden rounded-full bg-line/70"
                title={
                  u.quiz_attempts
                    ? `Test average over ${plural(u.quiz_attempts, "attempt")}`
                    : "No tests yet"
                }
              >
                <div
                  className={`h-full rounded-full ${(u.avg_quiz_percent ?? 0) >= 75 ? "bg-success" : (u.avg_quiz_percent ?? 0) >= 50 ? "bg-primary-dark" : "bg-warning"}`}
                  style={{ width: `${u.avg_quiz_percent ?? 0}%` }}
                />
              </div>
            </div>
          </td>
          <td className="whitespace-nowrap">
            {u.parents_count ? (
              <span className="text-xs text-ink-2">
                {plural(u.parents_count, "parent")}
              </span>
            ) : (
              <span className="text-xs text-ink-3">None linked</span>
            )}
          </td>
        </>
      ) : role === "teacher" ? (
        <td className="text-xs">
          {u.classes_count || u.subjects_count ? (
            `${plural(u.classes_count ?? 0, "class", "classes")} · ${plural(u.subjects_count ?? 0, "subject")}`
          ) : (
            <span className="font-medium text-warning">Nothing assigned</span>
          )}
        </td>
      ) : role === "parent" ? (
        <td className="text-xs">
          {u.children?.length ? (
            u.children.map((c) => c.name).join(", ")
          ) : (
            <span className="font-medium text-warning">No child linked</span>
          )}
        </td>
      ) : (
        <td>
          <span className="rounded-full bg-primary-light px-2.5 py-0.5 text-xs font-medium text-ink-2 ring-1 ring-inset ring-line">
            {ROLE_LABELS[u.role as Role] ?? u.role}
          </span>
        </td>
      )}
      {showBranch && (
        <td className="whitespace-nowrap text-xs">
          {u.branch?.name ?? (
            <span className="text-ink-3">Whole institution</span>
          )}
        </td>
      )}
      <td className="whitespace-nowrap text-xs">
        <span className="inline-flex items-center gap-1.5">
          <span
            aria-hidden
            className={`size-1.5 rounded-full ${recent(u.last_login_at) ? "bg-success" : last ? "bg-ink-3/50" : "bg-warning"}`}
          />
          {last ?? <span className="text-ink-3">Never</span>}
        </span>
      </td>
      <td>
        <StatusPill
          tone={
            u.status === "active"
              ? "success"
              : u.status === "blocked"
                ? "danger"
                : u.status === "on_hold" || u.status === "invited"
                  ? "warning"
                  : "neutral"
          }
        >
          {STATUS[u.status] ?? u.status}
        </StatusPill>
        {u.status === "invited" && u.invite && <p className="mt-1 text-xs text-ink-3">{inviteSentText(u.invite)}</p>}
      </td>
      <td className="text-right">
        <div className="flex justify-end gap-1.5">
          {/* not in legacy (2026-11-29): when a super admin allows it for the institution. */}
          {loginAs && u.role === "branch_manager" && u.status === "active" && (
            <LoginAsButton id={u.id} name={u.name} back={back} />
          )}
          {u.status === "invited" && ["student", "teacher", "parent"].includes(u.role) && <InviteActions userId={u.id} />}
          {["student", "parent"].includes(u.role) && u.status !== "invited" && <ResetPasswordButton user={u} />}
          <button
            type="button"
            onClick={onToggle}
            className="self-start rounded-lg px-2.5 py-1 text-xs font-medium text-ink-2 ring-1 ring-line transition hover:bg-page hover:text-ink"
          >
            {u.status === "active" || u.status === "invited"
              ? "Deactivate"
              : u.status === "on_hold"
                ? "Approve"
                : "Activate"}
          </button>
          {/* not in legacy (2026-12-22) */}
          {["student", "teacher"].includes(u.role) && (
            <DeleteButton
              action={() => deleteUser(u.id)}
              confirmText={deleteText(u)}
              onDone={onDeleted}
              className="self-start rounded-lg px-2.5 py-1 text-xs font-medium text-danger ring-1 ring-danger/30 transition hover:bg-danger/10 disabled:opacity-50"
            />
          )}
        </div>
      </td>
    </tr>
  );
}

/** not in legacy (2026-12-22): what deleting a student or teacher removes, asked first. */
export const deleteText = (u: { name: string; role: string }) =>
  u.role === "teacher"
    ? `Delete ${u.name} for good? They are removed from their classes and subjects. A teacher who set homework or hosts live classes can't be deleted: switch them off instead.`
    : `Delete ${u.name} for good? Their marks, attendance and progress are deleted too, and this can't be undone. Their parents' accounts stay. To keep the records, switch the student off instead.`;
