"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import type { ReactNode } from "react";
import { inputClass } from "@/components/form";
import {
  EmptyState,
  PageHero,
  Segmented,
  StatusPill,
  heroSecondary,
} from "@/components/kit";
import { Pagination, toParams } from "@/components/list-tools";
import { Select } from "@/components/select";
import { TableCard, secondaryButtonClass } from "@/components/ui";
import { PageSkeleton, usePageData } from "@/components/browser-page";
import { useShell } from "@/components/client-shell";
import type { PageMeta } from "@/lib/admin-api";
import type { AdminActivity, SchoolRow, superApi } from "@/lib/super-api";
import { useBrowserData } from "@/lib/use-browser-data";
import { LoginAsButton } from "@/components/login-as-button";
import { tone } from "../format";
import {
  InstitutionAvatar,
  ago,
  daysUntil,
} from "../institutions/institution-parts";
import { useTotals } from "../browser-kit";
import {
  Initials,
  SearchForm,
  hrefWith,
  plural,
} from "../institutions/list-parts";
import { rolePagePath, type UserRolePage } from "./user-roles";

const n = (x: number) => x.toLocaleString("en-IN");
/** The breakdown makes one count call per institution, so only for a platform with few of them. */
const BREAKDOWN_MAX = 20;

/**
 * not in legacy layout: one role's accounts (see user-roles.ts), with search, institution filter and a breakdown.
 * Rendered by /super/users/[role]; loaded in the browser (2026-11-30).
 */
export function RoleUsers({
  page,
  nav,
}: {
  page: UserRolePage;
  nav: ReactNode;
}) {
  const base = rolePagePath(page);
  const sp = toParams(Object.fromEntries(useSearchParams()), [
    "type",
    "q",
    "school_id",
    "page",
  ]);
  const type =
    page.roles.find((r) => r.key === sp.get("type"))?.key ?? page.roles[0].key;
  const q = sp.get("q") ?? "";
  const school = page.bySchool ? (sp.get("school_id") ?? "") : "";
  // API query: the role, plus the search / institution / page from the URL.
  const api = new URLSearchParams({ role: type });
  for (const k of ["q", "page"] as const) if (sp.get(k)) api.set(k, sp.get(k)!);
  if (school) api.set("school_id", school);

  const { user: me } = useShell();
  const admins = type === "super_admin";
  const schoolsReq = useBrowserData<SchoolRow[]>(
    page.bySchool ? "/super/schools" : null,
    { per_page: 100 },
  );
  const usersReq = usePageData<Row[]>(
    "/super/users",
    Object.fromEntries(api),
    "the users",
  );
  const activityReq = useBrowserData<AdminActivity[]>(
    admins ? "/super/admin-activity" : null,
  ); // a failed call shows no activity, as before
  const schools = schoolsReq.data ?? [];
  const direct = schools.find((s) => s.is_direct);
  const ready = !page.bySchool || !schoolsReq.loading;
  // Role totals keep the search (per_page=1 calls; only `meta.total` is read): one per type, the Direct share, one per institution.
  const one = (role: string, set: Record<string, string> = {}) => ({
    role,
    ...(q && { q }),
    ...set,
  });
  const showDirect = page.direct && !!direct && !school;
  const showPerSchool =
    page.bySchool && !school && schools.length <= BREAKDOWN_MAX;
  const totals = useTotals(
    "/super/users",
    ready
      ? [
          ...page.roles.map((r) =>
            one(r.key, school ? { school_id: school } : {}),
          ),
          ...(showDirect ? [one(type, { school_id: String(direct!.id) })] : []),
          ...(showPerSchool
            ? schools.map((s) => one(type, { school_id: String(s.id) }))
            : []),
        ]
      : null,
  );
  if (usersReq.gate || !usersReq.data || !usersReq.meta) return usersReq.gate;
  if (!totals || (admins && activityReq.loading)) return <PageSkeleton />;
  const users = usersReq.data;
  const meta = usersReq.meta as unknown as PageMeta;
  const activity = activityReq.data ?? [];
  const typeTotals = totals.slice(0, page.roles.length);
  const directTotal = showDirect ? totals[page.roles.length] : null;
  const perSchool = showPerSchool
    ? schools.map((s, i) => ({
        s,
        c: totals[page.roles.length + (showDirect ? 1 : 0) + i],
      }))
    : null;
  const total = typeTotals[page.roles.findIndex((r) => r.key === type)] ?? 0;
  const schoolName = schools.find((s) => String(s.id) === school)?.name;
  const typeLabel = page.roles.find((r) => r.key === type)!.label;
  const ranked =
    perSchool?.filter((x) => x.c > 0).sort((a, b) => b.c - a.c) ?? [];
  const href = (next: Record<string, string>) => hrefWith(base, sp, next);
  const filtered = !!(q || school);

  const stats = [
    {
      label: typeLabel,
      value: n(total),
      hint: schoolName
        ? `in ${schoolName}`
        : q
          ? "matching the search"
          : "on the platform",
    },
    ...(directTotal !== null
      ? [
          {
            label: "In institutions",
            value: n(total - directTotal),
            hint: total
              ? `${Math.round(((total - directTotal) / total) * 100)}% of ${typeLabel.toLowerCase()}`
              : "none yet",
          },
          {
            label: "Individual",
            value: n(directTotal),
            hint: "Bodhira Direct",
          },
        ]
      : []),
    ...(perSchool
      ? [
          {
            label: "Institutions",
            value: n(ranked.filter((x) => !x.s.is_direct).length),
            hint: `with ${typeLabel.toLowerCase()}`,
          },
        ]
      : []),
    ...(page.roles.length > 1
      ? page.roles
          .filter((r) => r.key !== type)
          .map((r) => ({
            label: r.label,
            value: n(typeTotals[page.roles.indexOf(r)] ?? 0),
            hint: "see the tab below",
          }))
      : []),
    // Super admins: access and accountability across the (few) accounts.
    ...(admins
      ? (() => {
          const recent = users.filter(
            (u) => u.last_login_at && daysUntil(u.last_login_at) >= -30,
          ).length;
          const never = users.filter((u) => !u.last_login_at).length;
          const sessions = users.reduce(
            (a, u) => a + (u.access?.sessions ?? 0),
            0,
          );
          const imps = users.reduce(
            (a, u) => a + (u.access?.impersonations_30d ?? 0),
            0,
          );
          return [
            {
              label: "Signed in (30 days)",
              value: n(recent),
              hint: never
                ? `${n(never)} never signed in`
                : "everyone has signed in",
            },
            {
              label: "Active sessions",
              value: n(sessions),
              hint: "signed-in devices",
            },
            {
              label: "Login as (30 days)",
              value: n(imps),
              hint: "audited sessions",
            },
          ];
        })()
      : []),
    // Parents: family totals over the listed parents.
    ...(type === "parent"
      ? (() => {
          const kids = users.reduce(
            (a, u) => a + (u.family?.children.length ?? 0),
            0,
          );
          const none = users.filter((u) => !u.family?.children.length).length;
          const msgs = users.reduce(
            (a, u) => a + (u.family?.messages_sent ?? 0),
            0,
          );
          const scope =
            meta.last_page > 1 ? "on this page" : "across these parents";
          return [
            { label: "Children linked", value: n(kids), hint: scope },
            {
              label: "No child linked",
              value: n(none),
              hint: none ? "link from the student" : "everyone is linked",
            },
            { label: "Messages sent", value: n(msgs), hint: "to teachers" },
          ];
        })()
      : []),
    // Teachers: teaching totals over the listed teachers (this page when there are several pages).
    ...(type === "teacher"
      ? (() => {
          const sum = (
            k: "students" | "to_grade" | "live_upcoming" | "quizzes_published",
          ) => users.reduce((a, u) => a + (u.teaching?.[k] ?? 0), 0);
          const scope =
            meta.last_page > 1 ? "on this page" : "across these teachers";
          return [
            {
              label: "Students taught",
              value: n(sum("students")),
              hint: scope,
            },
            {
              label: "Waiting to be graded",
              value: n(sum("to_grade")),
              hint: sum("to_grade") ? "submissions" : "all caught up",
            },
            {
              label: "Published tests",
              value: n(sum("quizzes_published")),
              hint: `${n(sum("live_upcoming"))} live classes upcoming`,
            },
          ];
        })()
      : []),
  ];

  return (
    <div className="space-y-6">
      {nav}
      <PageHero
        eyebrow={page.path ? "Institutions" : "Users"}
        icon={page.icon}
        title={page.title}
        subtitle={page.subtitle}
        chips={schoolName ? [{ label: schoolName, tone: "brand" }] : undefined}
        actions={
          page.slug === "students" ? (
            <Link href="/app/individual-students" className={heroSecondary}>
              Individual students
            </Link>
          ) : page.slug === "super-admins" ? (
            <Link href="/app/staff" className={heroSecondary}>
              Staff
            </Link>
          ) : undefined
        }
        stats={stats}
      />

      <div className="space-y-3 rounded-2xl bg-card p-3 shadow-card ring-1 ring-line">
        <SearchForm
          action={base}
          value={q}
          label={`Search ${page.title.toLowerCase()}`}
          placeholder="Search name, email or phone…"
          keep={{ type: type === page.roles[0].key ? "" : type }}
        >
          {page.bySchool && (
            <>
              <label className="sr-only" htmlFor="users-school">
                Institution
              </label>
              <Select
                id="users-school"
                name="school_id"
                defaultValue={school}
                className={`${inputClass} w-auto min-w-52 py-2 text-sm`}
              >
                <option value="">All institutions</option>
                {schools.map((s) => (
                  <option key={s.id} value={String(s.id)}>
                    {s.name}
                  </option>
                ))}
              </Select>
              <button className={`${secondaryButtonClass} py-2`}>Apply</button>
            </>
          )}
        </SearchForm>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2 px-0.5 text-xs text-ink-3">
          {page.roles.length > 1 && (
            <Segmented
              label="Type"
              items={page.roles.map((r, i) => ({
                key: r.key,
                href: href({ type: i ? r.key : "" }),
                on: type === r.key,
                label: r.label,
                count: typeTotals[i],
              }))}
            />
          )}
          <span>
            <b className="font-semibold tabular-nums text-ink">
              {n(meta.total)}
            </b>{" "}
            {meta.total === 1 ? "account" : "accounts"}
            {filtered ? " match" : ""}
          </span>
          {filtered && (
            <Link
              href={type === page.roles[0].key ? base : `${base}?type=${type}`}
              className="font-medium text-brand hover:underline"
            >
              Clear filters
            </Link>
          )}
        </div>
      </div>

      {/* By institution: one chip per institution with its count; click to filter (full-width table below). */}
      {ranked.length > 0 && (
        <nav
          aria-label="By institution"
          className="flex flex-wrap items-center gap-2"
        >
          <span className="text-[11px] font-semibold uppercase tracking-wide text-ink-3">
            By institution
          </span>
          {ranked.map(({ s: inst, c }) => (
            <Link
              key={inst.id}
              href={href({ school_id: String(inst.id) })}
              className="inline-flex items-center gap-2 rounded-full bg-card py-1 pl-1 pr-3 text-xs shadow-xs ring-1 ring-line transition hover:ring-primary"
            >
              <InstitutionAvatar name={inst.name} size="sm" />
              <span className="max-w-44 truncate text-ink">{inst.name}</span>
              <b className="tabular-nums text-ink">{n(c)}</b>
            </Link>
          ))}
        </nav>
      )}

      <div className="grid gap-6 [&>*]:min-w-0">
        <div className="space-y-4">
          {users.length && admins ? (
            <div className="space-y-6">
              <div className="overflow-hidden rounded-2xl bg-card shadow-card ring-1 ring-line">
                <ul className="divide-y divide-line">
                  {users.map((u) => (
                    <SuperAdminRow key={u.id} u={u} you={u.id === me?.id} />
                  ))}
                </ul>
                <p className="border-t border-line bg-page/40 px-5 py-2.5 text-[11px] text-ink-3">
                  Super admins can&apos;t be signed in as. Use{" "}
                  <b className="font-medium text-ink-2">Login as</b> on
                  students, teachers, parents, institution admins and staff
                  instead.
                </p>
              </div>
              <ActivityFeed items={activity} />
            </div>
          ) : users.length && type === "parent" ? (
            <div className="overflow-hidden rounded-2xl bg-card shadow-card ring-1 ring-line">
              <ul className="divide-y divide-line">
                {users.map((u) => (
                  <ParentRow
                    key={u.id}
                    u={u}
                    bySchool={page.bySchool}
                    back={base}
                  />
                ))}
              </ul>
            </div>
          ) : users.length && type === "teacher" ? (
            <div className="overflow-hidden rounded-2xl bg-card shadow-card ring-1 ring-line">
              <ul className="divide-y divide-line">
                {users.map((u) => (
                  <TeacherRow
                    key={u.id}
                    u={u}
                    bySchool={page.bySchool}
                    back={base}
                  />
                ))}
              </ul>
            </div>
          ) : users.length ? (
            <TableCard>
              <table className="data-table">
                <thead>
                  <tr>
                    <th scope="col">Name</th>
                    {page.bySchool && <th scope="col">Institution</th>}
                    {type === "student" && <th scope="col">Class</th>}
                    {type === "student" && <th scope="col">Progress</th>}
                    {type === "student" && (
                      <th scope="col" className="num">
                        Parents
                      </th>
                    )}
                    {type === "student" && <th scope="col">Plan</th>}
                    {type === "teacher" && (
                      <th scope="col" className="num">
                        Classes led
                      </th>
                    )}
                    {type === "parent" && (
                      <th scope="col" className="num">
                        Children
                      </th>
                    )}
                    <th scope="col">Activity</th>
                    <th scope="col">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {users.map((u) => (
                    <tr key={u.id}>
                      <td>
                        <span className="flex items-center gap-2.5">
                          <Initials
                            name={u.name}
                            className="size-8 text-[11px]"
                          />
                          <span className="min-w-0">
                            <span className="block font-medium text-ink">
                              {u.name}
                            </span>
                            <span className="block max-w-56 truncate text-xs text-ink-3">
                              {[u.email, u.phone].filter(Boolean).join(" · ") ||
                                "No contact details"}
                            </span>
                          </span>
                        </span>
                      </td>
                      {page.bySchool && (
                        <td className="whitespace-nowrap">
                          {u.school ? (
                            u.school_slug ? (
                              <Link
                                href={`/app/institutions/${u.school_slug}`}
                                className="hover:underline"
                              >
                                {u.school}
                              </Link>
                            ) : (
                              u.school
                            )
                          ) : (
                            <span className="text-ink-3">—</span>
                          )}
                          {u.branch && (
                            <span className="block text-xs text-ink-3">
                              {u.branch} branch
                            </span>
                          )}
                        </td>
                      )}
                      {type === "student" && (
                        <td className="whitespace-nowrap">
                          {u.classes ? (
                            u.classes.split(", ").map((c) => (
                              <span
                                key={c}
                                className="mr-1 rounded-md bg-page px-1.5 py-0.5 text-xs font-medium text-ink-2 ring-1 ring-inset ring-line"
                              >
                                {c}
                              </span>
                            ))
                          ) : u.grade ? (
                            <span className="text-xs">Grade {u.grade}</span>
                          ) : (
                            <span className="text-xs text-ink-3">—</span>
                          )}
                        </td>
                      )}
                      {type === "student" && (
                        <td className="min-w-40">
                          <span className="block text-xs text-ink-2">
                            {plural(u.lessons_completed ?? 0, "lesson")} done
                          </span>
                          {u.quiz_avg !== null && u.quiz_avg !== undefined ? (
                            <span className="mt-1 flex items-center gap-2">
                              <span className="h-1.5 w-20 overflow-hidden rounded-full bg-primary-light">
                                <span
                                  className={`block h-full rounded-full ${u.quiz_avg >= 60 ? "bg-success" : "bg-warning"}`}
                                  style={{ width: `${u.quiz_avg}%` }}
                                />
                              </span>
                              <span className="text-[11px] tabular-nums text-ink-3">
                                {u.quiz_avg}% ·{" "}
                                {plural(u.quiz_attempts ?? 0, "test", "tests")}
                              </span>
                            </span>
                          ) : (
                            <span className="block text-[11px] text-ink-3">
                              No tests yet
                            </span>
                          )}
                        </td>
                      )}
                      {type === "student" && (
                        <td
                          className={`num ${u.parents_count ? "" : "text-ink-3"}`}
                        >
                          {u.parents_count ?? 0}
                        </td>
                      )}
                      {type === "student" && (
                        <td className="whitespace-nowrap text-xs">
                          {u.subscription ? (
                            <span className="flex flex-col">
                              <span className="font-medium capitalize text-ink">
                                {u.subscription.plan.replace(/_/g, " ")}
                              </span>
                              <span className="capitalize text-ink-3">
                                {u.subscription.status}
                              </span>
                            </span>
                          ) : (
                            <span className="text-ink-3">Institution</span>
                          )}
                        </td>
                      )}
                      {type === "teacher" && (
                        <td
                          className={`num ${u.classes_led ? "" : "text-ink-3"}`}
                        >
                          {u.classes_led ?? 0}
                        </td>
                      )}
                      {type === "parent" && (
                        <td
                          className={`num ${u.children_count ? "" : "text-warning"}`}
                        >
                          {u.children_count ?? 0}
                        </td>
                      )}
                      <td className="whitespace-nowrap text-xs">
                        {u.last_login_at ? (
                          <span className="text-ink">
                            Signed in {ago(u.last_login_at)}
                          </span>
                        ) : (
                          <span className="text-ink-3">Never signed in</span>
                        )}
                        <span className="block text-[11px] text-ink-3">
                          Joined{" "}
                          {u.created_at
                            ? new Date(u.created_at).toLocaleDateString(
                                "en-IN",
                                {
                                  day: "numeric",
                                  month: "short",
                                  year: "numeric",
                                  timeZone: "Asia/Kolkata",
                                },
                              )
                            : "—"}
                        </span>
                      </td>
                      <td>
                        <span className="flex flex-col items-start gap-1.5">
                          <StatusPill tone={tone(u.status)}>
                            <span className="capitalize">{u.status}</span>
                          </StatusPill>
                          {canLoginAs(u) && (
                            <LoginAsButton
                              id={u.id}
                              name={u.name}
                              back={base}
                            />
                          )}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </TableCard>
          ) : (
            <div className="rounded-2xl bg-card shadow-card ring-1 ring-line">
              <EmptyState
                icon={page.icon}
                title={
                  filtered
                    ? `No ${typeLabel.toLowerCase()} match`
                    : `No ${typeLabel.toLowerCase()} yet`
                }
                hint={
                  filtered ? "Try another search or institution." : undefined
                }
                action={
                  filtered && (
                    <Link
                      href={base}
                      className="text-sm font-medium text-brand hover:underline"
                    >
                      Show all {page.title.toLowerCase()}
                    </Link>
                  )
                }
              />
            </div>
          )}
          {meta.last_page > 1 && (
            <Pagination
              base={base}
              params={sp}
              page={meta.current_page}
              lastPage={meta.last_page}
              perPage={meta.per_page}
              total={meta.total}
            />
          )}
        </div>
      </div>
    </div>
  );
}

type Row = Awaited<ReturnType<typeof superApi.users>>["users"][number];

/** A teacher as a card row: who, what they teach, their workload, and activity (not in legacy). */
function TeacherRow({
  u,
  bySchool,
  back,
}: {
  u: Row;
  bySchool: boolean;
  back: string;
}) {
  const t = u.teaching;
  const subjects = t?.subjects ? t.subjects.split(", ") : [];
  const fig = (
    label: string,
    value: ReactNode,
    note?: ReactNode,
    warn = false,
  ) => (
    <div className="min-w-0">
      <p className="text-[11px] text-ink-3">{label}</p>
      <p
        className={`text-sm font-semibold tabular-nums ${warn ? "text-warning" : "text-ink"}`}
      >
        {value}
      </p>
      {note && <p className="truncate text-[10px] text-ink-3">{note}</p>}
    </div>
  );
  return (
    <li className="flex flex-col gap-3 px-5 py-4 transition hover:bg-primary-light/30 lg:flex-row lg:items-center lg:gap-6">
      <div className="flex min-w-0 items-start gap-3 lg:w-[30%] lg:shrink-0">
        <Initials name={u.name} className="size-11 text-sm" />
        <div className="min-w-0 flex-1">
          <p className="font-medium text-ink">{u.name}</p>
          <p className="truncate text-xs text-ink-2">
            {[u.email, u.phone].filter(Boolean).join(" · ") || (
              <span className="text-ink-3">No contact details</span>
            )}
          </p>
          {bySchool && u.school && (
            <p className="truncate text-xs text-ink-3">
              {u.school_slug ? (
                <Link
                  href={`/app/institutions/${u.school_slug}`}
                  className="hover:text-ink hover:underline"
                >
                  {u.school}
                </Link>
              ) : (
                u.school
              )}
              {u.branch ? ` · ${u.branch} branch` : ""}
            </p>
          )}
          <div className="mt-1.5 flex flex-wrap gap-1">
            {subjects.length ? (
              <>
                {subjects.slice(0, 4).map((sb) => (
                  <span
                    key={sb}
                    className="rounded-md bg-page px-1.5 py-0.5 text-[11px] font-medium text-ink-2 ring-1 ring-inset ring-line"
                  >
                    {sb}
                  </span>
                ))}
                {subjects.length > 4 && (
                  <span
                    className="rounded-md px-1.5 py-0.5 text-[11px] text-ink-3"
                    title={subjects.slice(4).join(", ")}
                  >
                    +{subjects.length - 4} more
                  </span>
                )}
              </>
            ) : (
              <span className="text-[11px] font-medium text-warning">
                No subjects assigned
              </span>
            )}
          </div>
        </div>
      </div>
      <div className="grid min-w-0 flex-1 grid-cols-2 gap-x-5 gap-y-2.5 sm:grid-cols-5">
        {fig(
          "Classes",
          t?.classes ?? 0,
          u.classes_led ? `leads ${u.classes_led}` : "not a class teacher",
          !t?.classes,
        )}
        {fig(
          "Students",
          (t?.students ?? 0).toLocaleString("en-IN"),
          "in their classes",
        )}
        {fig(
          "Assignments",
          t?.assignments ?? 0,
          t?.to_grade ? (
            <span className="font-medium text-warning">
              {t.to_grade} to grade
            </span>
          ) : (
            "nothing to grade"
          ),
        )}
        {fig(
          "Tests",
          t?.quizzes ?? 0,
          `${t?.quizzes_published ?? 0} published`,
        )}
        {fig(
          "Live classes",
          t?.live_upcoming ?? 0,
          `upcoming · ${t?.live_held ?? 0} held`,
        )}
      </div>
      <div className="flex shrink-0 flex-wrap items-center gap-x-3 gap-y-1 lg:w-44 lg:flex-col lg:items-end lg:text-right">
        <StatusPill tone={tone(u.status)}>
          <span className="capitalize">{u.status}</span>
        </StatusPill>
        <p className="text-[11px] text-ink-3">
          {u.last_login_at ? (
            <>
              Signed in{" "}
              <b className="font-medium text-ink-2">{ago(u.last_login_at)}</b>
            </>
          ) : (
            "Never signed in"
          )}
        </p>
        <p className="text-[11px] text-ink-3">
          Joined{" "}
          {u.created_at
            ? new Date(u.created_at).toLocaleDateString("en-IN", {
                day: "numeric",
                month: "short",
                year: "numeric",
                timeZone: "Asia/Kolkata",
              })
            : "—"}
        </p>
        {canLoginAs(u) && <LoginAsButton id={u.id} name={u.name} back={back} />}
      </div>
    </li>
  );
}

/** JSON from the database carries UTC timestamps without a zone marker. */
const utc = (s: string | null) =>
  s ? (/[zZ]|[+-]\d\d:?\d\d$/.test(s) ? s : `${s}Z`) : null;

/** A parent as a card row: who, their children with class and progress, and how they engage (not in legacy). */
function ParentRow({
  u,
  bySchool,
  back,
}: {
  u: Row;
  bySchool: boolean;
  back: string;
}) {
  const f = u.family;
  const kids = f?.children ?? [];
  return (
    <li className="flex flex-col gap-3 px-5 py-4 transition hover:bg-primary-light/30 lg:flex-row lg:items-start lg:gap-6">
      <div className="flex min-w-0 items-start gap-3 lg:w-[26%] lg:shrink-0">
        <Initials name={u.name} className="size-11 text-sm" />
        <div className="min-w-0 flex-1">
          <p className="font-medium text-ink">{u.name}</p>
          <p className="truncate text-xs text-ink-2">
            {[u.email, u.phone].filter(Boolean).join(" · ") || (
              <span className="text-ink-3">No contact details</span>
            )}
          </p>
          {bySchool && u.school && (
            <p className="truncate text-xs text-ink-3">
              {u.school_slug ? (
                <Link
                  href={`/app/institutions/${u.school_slug}`}
                  className="hover:text-ink hover:underline"
                >
                  {u.school}
                </Link>
              ) : (
                u.school
              )}
            </p>
          )}
        </div>
      </div>
      <div className="min-w-0 flex-1">
        <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-wide text-ink-3">
          Children · {kids.length}
        </p>
        {kids.length ? (
          <ul className="grid gap-2 sm:grid-cols-2">
            {kids.map((k) => (
              <li
                key={k.name + (k.classes ?? "")}
                className="rounded-xl bg-page/60 px-3 py-2 ring-1 ring-inset ring-line"
              >
                <p className="flex items-center justify-between gap-2">
                  <span className="truncate text-sm font-medium text-ink">
                    {k.name}
                  </span>
                  {k.relation && (
                    <span className="shrink-0 rounded-full bg-card px-2 py-px text-[10px] font-medium capitalize text-ink-2 ring-1 ring-inset ring-line">
                      {k.relation}
                    </span>
                  )}
                </p>
                <p className="truncate text-[11px] text-ink-3">
                  {[
                    k.classes
                      ? `Class ${k.classes}`
                      : k.grade
                        ? `Grade ${k.grade}`
                        : null,
                    k.school,
                  ]
                    .filter(Boolean)
                    .join(" · ") || "Not in a class"}
                </p>
                <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[11px] text-ink-2">
                  <span>{plural(k.lessons, "lesson")} done</span>
                  {k.quiz_avg !== null ? (
                    <span className="inline-flex items-center gap-1.5">
                      <span className="h-1.5 w-10 overflow-hidden rounded-full bg-card ring-1 ring-inset ring-line">
                        <span
                          className={`block h-full rounded-full ${k.quiz_avg >= 60 ? "bg-success" : "bg-warning"}`}
                          style={{ width: `${k.quiz_avg}%` }}
                        />
                      </span>
                      {k.quiz_avg}% tests
                    </span>
                  ) : (
                    <span className="text-ink-3">no tests</span>
                  )}
                  <span className="text-ink-3">
                    {k.last_login_at
                      ? `active ${ago(utc(k.last_login_at))}`
                      : "never signed in"}
                  </span>
                </p>
              </li>
            ))}
          </ul>
        ) : (
          <p className="rounded-xl bg-warning-light px-3 py-2 text-xs font-medium text-warning ring-1 ring-inset ring-warning/25">
            No child linked yet: link this parent from the student&apos;s page.
          </p>
        )}
      </div>
      <div className="flex shrink-0 flex-wrap items-center gap-x-3 gap-y-1 lg:w-48 lg:flex-col lg:items-end lg:text-right">
        <StatusPill tone={tone(u.status)}>
          <span className="capitalize">{u.status}</span>
        </StatusPill>
        <p className="text-[11px] text-ink-3">
          {u.last_login_at ? (
            <>
              Signed in{" "}
              <b className="font-medium text-ink-2">{ago(u.last_login_at)}</b>
            </>
          ) : (
            "Never signed in"
          )}
        </p>
        <p className="text-[11px] text-ink-3">
          {plural(f?.messages_sent ?? 0, "message")} ·{" "}
          {plural(f?.conversations ?? 0, "chat")}
        </p>
        {f?.last_message_at && (
          <p className="text-[11px] text-ink-3">
            Last message {ago(utc(f.last_message_at))}
          </p>
        )}
        <p className="text-[11px] text-ink-3">
          Joined{" "}
          {u.created_at
            ? new Date(u.created_at).toLocaleDateString("en-IN", {
                day: "numeric",
                month: "short",
                year: "numeric",
                timeZone: "Asia/Kolkata",
              })
            : "—"}
        </p>
        {canLoginAs(u) && <LoginAsButton id={u.id} name={u.name} back={back} />}
      </div>
    </li>
  );
}

/** "Login as" is offered for active accounts that aren't super admins (the API enforces the same). */
const canLoginAs = (u: Row) =>
  u.status === "active" && u.role !== "super_admin";

/** Audit action keys as people read them. */
const ACTIONS: Record<string, string> = {
  "user.impersonate": "Signed in as",
  "staff.created": "Added staff",
  "staff.updated": "Updated staff",
  "integration_settings.updated": "Changed integration settings",
  "integration_settings.tested": "Tested an integration",
  "mail_settings.updated": "Changed mail settings",
};
const actionLabel = (a: string) =>
  ACTIONS[a] ?? a.replace(/[._]/g, " ").replace(/^./, (c) => c.toUpperCase());
const when = (iso: string | null | undefined) =>
  iso
    ? new Date(iso).toLocaleDateString("en-IN", {
        day: "numeric",
        month: "short",
        year: "numeric",
        timeZone: "Asia/Kolkata",
      })
    : "—";

/** A super admin as a card row: identity, access (sessions, audited actions) and activity (not in legacy). */
function SuperAdminRow({ u, you }: { u: Row; you: boolean }) {
  const a = u.access;
  const fig = (label: string, value: ReactNode, note?: ReactNode) => (
    <div className="min-w-0">
      <p className="text-[11px] text-ink-3">{label}</p>
      <p className="text-sm font-semibold tabular-nums text-ink">{value}</p>
      {note && <p className="truncate text-[10px] text-ink-3">{note}</p>}
    </div>
  );
  return (
    <li className="flex flex-col gap-3 px-5 py-4 lg:flex-row lg:items-center lg:gap-6">
      <div className="flex min-w-0 items-center gap-3 lg:w-[40%] lg:shrink-0">
        <span className="relative">
          <Initials name={u.name} className="size-11 text-sm" />
          <span
            aria-hidden
            className={`absolute -bottom-0.5 -right-0.5 size-3 rounded-full ring-2 ring-card ${a?.sessions ? "bg-success" : "bg-ink-3/40"}`}
            title={a?.sessions ? "Has an active session" : "No active session"}
          />
        </span>
        <div className="min-w-0 flex-1">
          <p className="flex items-center gap-1.5 font-medium text-ink">
            <span className="truncate">{u.name}</span>
            {you && (
              <span className="shrink-0 rounded-full bg-brand px-1.5 py-px text-[10px] font-semibold text-on-brand">
                You
              </span>
            )}
          </p>
          <p className="truncate text-xs text-ink-2">
            {[u.email, u.phone].filter(Boolean).join(" · ") || (
              <span className="text-ink-3">No contact details</span>
            )}
          </p>
          <p className="truncate text-[11px] text-ink-3">
            {a?.last_action ? (
              <>
                Last action: {actionLabel(a.last_action)} ·{" "}
                {ago(utc(a.last_action_at))}
              </>
            ) : (
              "No audited actions yet"
            )}
          </p>
        </div>
      </div>
      <div className="grid min-w-0 flex-1 grid-cols-3 gap-x-5 gap-y-2.5 lg:max-w-md">
        {fig("Sessions", a?.sessions ?? 0, "devices")}
        {fig("Actions", a?.actions_30d ?? 0, "last 30 days")}
        {fig("Login as", a?.impersonations_30d ?? 0, "last 30 days")}
      </div>
      <div className="flex shrink-0 flex-wrap items-center gap-x-3 gap-y-1 lg:w-40 lg:flex-col lg:items-end lg:text-right">
        <StatusPill tone={tone(u.status)}>
          <span className="capitalize">{u.status}</span>
        </StatusPill>
        <p className="text-[11px] text-ink-3">
          {u.last_login_at ? (
            <>
              Signed in{" "}
              <b className="font-medium text-ink-2">{ago(u.last_login_at)}</b>
            </>
          ) : (
            <span className="text-warning">Never signed in</span>
          )}
        </p>
        <p className="text-[11px] text-ink-3">Joined {when(u.created_at)}</p>
      </div>
    </li>
  );
}

/** The latest audited super admin actions, newest first. */
function ActivityFeed({ items }: { items: AdminActivity[] }) {
  return (
    <section
      aria-labelledby="admin-activity"
      className="h-fit overflow-hidden rounded-2xl bg-card shadow-card ring-1 ring-line"
    >
      <header className="border-b border-line px-5 py-4">
        <h2 id="admin-activity" className="text-base font-semibold text-ink">
          Recent activity
        </h2>
        <p className="text-xs text-ink-3">
          Audited actions by super admins, including every Login as
        </p>
      </header>
      {items.length ? (
        <ol className="grid divide-y divide-line lg:grid-cols-2 lg:divide-y-0 lg:[&>li]:border-b lg:[&>li]:border-line lg:[&>li:nth-child(odd)]:border-r">
          {items.slice(0, 10).map((e) => (
            <li key={e.id} className="flex items-start gap-3 px-5 py-3">
              <span
                aria-hidden
                className={`mt-1.5 size-2 shrink-0 rounded-full ${e.action === "user.impersonate" ? "bg-warning" : "bg-primary"}`}
              />
              <div className="min-w-0 flex-1">
                <p className="text-sm text-ink">
                  <b className="font-medium">{e.actor.name}</b>{" "}
                  <span className="text-ink-2">
                    {actionLabel(e.action).toLowerCase()}
                  </span>
                  {e.subject && (
                    <>
                      {" "}
                      <b className="font-medium">{e.subject}</b>
                    </>
                  )}
                </p>
                <p className="text-[11px] text-ink-3">
                  {ago(e.created_at)}
                  {e.ip ? ` · ${e.ip}` : ""}
                </p>
              </div>
            </li>
          ))}
        </ol>
      ) : (
        <EmptyState icon="🧾" title="No activity yet" />
      )}
    </section>
  );
}
