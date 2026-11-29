import type { ReactNode } from "react";
import { BranchManager } from "@/components/branches/branch-manager";
import { ProgressRing } from "@/components/charts/ProgressRing";
import { Panel, PageHero, Segmented, StatusPill, Trail, heroPrimary, heroSecondary, type Chip } from "@/components/kit";
import { ModalButton } from "@/components/kit-dialog";
import { toggleSchool } from "@/lib/super-actions";
import { mediaUrl } from "@/lib/media";
import { PLAN_KEYS, superApi } from "@/lib/super-api";
import { canonical } from "@/lib/canonical";
import { syllabusLabel } from "@/lib/boards";
import { tone } from "../../format";
import { GrantForm } from "./grant-form";
import { InstitutionOverview } from "./overview";
import { billingApi } from "@/lib/billing-api";
import { SchoolAdmins } from "./school-admins";
import { SchoolForm } from "../school-form";
import { ReadOnlyPanel } from "../read-only-panel";
import { Initials, cap, plural } from "../list-parts";
import { requireRole } from "@/lib/dal";
import { STAFF_ALL } from "@/lib/roles";

const day = (iso: string | null | undefined) => (iso ? new Date(iso).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" }) : null);
const none = (s: string) => <span className="text-ink-3">{s}</span>;

export default async function SuperSchoolPage({ params, searchParams }: PageProps<"/super/institutions/[id]">) {
  const me = await requireRole(...STAFF_ALL);
  const money = me.role !== "sales"; // Sales gets no plan, caps, MRR, grants or toggle (not in legacy)
  const rawTab = (await searchParams).tab;
  // Tabs (not in legacy, 2026-11-29): Overview, Settings (the edit form), Admins, Branches.
  const tab = rawTab === "branches" || rawTab === "admins" || rawTab === "settings" ? rawTab : "overview";
  const { id } = await params;
  const { school: s, stats } = await superApi.school(id);
  canonical(id, s.slug, "/institutions", tab === "overview" ? "" : `?tab=${tab}`);
  // The API's `?school=` query takes a numeric id only (the route-binding guard rewrites path params, not queries).
  const direct = !!s.is_direct;
  const billingRole = me.role === "super_admin" || me.role === "accounts";
  const [options, admins, branches, managers, row, payments] = await Promise.all([
    superApi.schoolFormOptions(String(s.id)),
    superApi.schoolAdmins(s.id),
    direct ? null : superApi.schoolBranches(s.id), // Bodhira Direct has no branches (422)
    // Branch managers come from the platform users list, which only super admins may read.
    !direct && me.role === "super_admin"
      ? superApi.users(new URLSearchParams({ role: "branch_manager", school_id: String(s.id), per_page: "100" })).then((r) => r.users).catch(() => null)
      : Promise.resolve(null),
    // The list row carries counts, last sign-in and who added it (the code is unique, so it finds just this one).
    superApi.schools(new URLSearchParams({ q: s.code, per_page: "5" })).then((r) => r.schools.find((x) => x.id === s.id)).catch(() => undefined),
    billingRole && !direct
      ? billingApi.payments(new URLSearchParams({ school_id: String(s.id) })).then((r) => r.payments).catch(() => null)
      : Promise.resolve(null),
  ]);
  const theme = s.settings?.theme;
  const logo = mediaUrl(s.logo);
  const plans = money && !direct;
  const location = [s.city, s.state, s.country].filter(Boolean).join(", ");
  const statusTone: Chip["tone"] = s.status === "active" ? "success" : s.status === "suspended" ? "danger" : "warning";
  const chosen = options.syllabi.filter((y) => options.selected.includes(y.id));

  const rows: [string, ReactNode][] = [
    ["Name", s.name],
    ["Code", <code key="c" className="text-[13px]">{s.code}</code>],
    ["Email", s.email ?? none("Not set")],
    ["Phone", s.phone ?? none("Not set")],
    ["Address", s.address ?? none("Not set")],
    ["Location", location || none("Not set")],
    ...(plans ? ([
      ["Plan", <span key="p" className="capitalize">{s.plan}{s.plan_expires_at && <span className="normal-case text-ink-3"> · until {day(s.plan_expires_at)}</span>}</span>],
      ["Seats", `${s.max_teachers ?? 0} teachers · ${s.max_students ?? 0} students`],
      ["Max branches", s.max_branches === 1 ? "1 (single location)" : String(s.max_branches ?? 1)],
    ] as [string, ReactNode][]) : []),
    ...(money && s.ai_daily_token_limit !== undefined ? ([["AI tokens / day", s.ai_daily_token_limit.toLocaleString("en-IN")]] as [string, ReactNode][]) : []),
    ["Syllabuses", chosen.length ? (
      <ul key="y" className="space-y-0.5">{chosen.map((y) => <li key={y.id}>{syllabusLabel(y)}</li>)}</ul>
    ) : <span key="y" className="font-medium text-warning">None selected</span>],
    ["Logo", logo ? (
      // eslint-disable-next-line @next/next/no-img-element -- signed media link
      <img key="l" src={logo} alt="" className="size-12 rounded-lg bg-card object-contain ring-1 ring-line" />
    ) : none("No logo")],
  ];

  const toggle = plans && (
    // not in legacy: Bodhira Direct can't be deactivated.
    <form action={toggleSchool.bind(null, s.id)}>
      <button className={heroSecondary}>{s.status === "active" ? "Deactivate" : "Activate"}</button>
    </form>
  );
  const base = `/institutions/${s.slug ?? s.id}`;

  return (
    <div className="space-y-6">
      <Trail items={[{ href: "/institutions", label: "Institutions" }, { href: base, label: s.name }, ...(tab === "overview" ? [] : [{ label: cap(tab) }])]} />
      <PageHero
        eyebrow={direct ? "Bodhira Direct" : "Institution"}
        title={s.name}
        accent={theme?.primary}
        icon={logo ? (
          // eslint-disable-next-line @next/next/no-img-element -- signed media link
          <img src={logo} alt="" className="size-full rounded-2xl object-contain p-2" />
        ) : s.name.slice(0, 1).toUpperCase()}
        subtitle={direct ? "Holds self sign-up students. Billing is per student (individual plans), so it has no plan, seat limits or Institution Admin." : undefined}
        chips={[
          { label: s.code, tone: "outline" },
          ...(direct ? [{ label: "Bodhira Direct", tone: "brand" as const }] : []),
          ...(plans && s.plan ? [{ label: `${cap(s.plan)} plan`, tone: "brand" as const }] : []),
          { label: cap(s.status), tone: statusTone },
        ]}
        details={[
          ["Email", s.email ?? "—"],
          ["Phone", s.phone ?? "—"],
          ["Location", location || "—"],
          ["Member since", day(s.created_at) ?? "—"],
          ...(plans ? ([["Plan expires", day(s.plan_expires_at) ?? "No expiry"]] as [string, ReactNode][]) : []),
        ]}
        actions={plans && (
          <>
            {toggle}
            <ModalButton label="Grant plan" title="Manual plan grant" description="Use this for offline payments (wire transfer / cheque) or to comp a plan." className={heroPrimary} size="lg">
              <GrantForm schoolId={s.id} plans={PLAN_KEYS} current={s.plan ?? "free"} maxBranches={s.max_branches ?? 1} />
            </ModalButton>
          </>
        )}
        stats={[
          { label: "Students", value: stats.students.toLocaleString("en-IN"), hint: direct ? "self sign-up" : money ? `of ${s.max_students} seats` : undefined },
          { label: "Teachers", value: stats.teachers.toLocaleString("en-IN"), hint: direct || !money ? undefined : `of ${s.max_teachers} seats` },
          { label: "Parents", value: stats.parents.toLocaleString("en-IN") },
          { label: "Classes", value: stats.classes.toLocaleString("en-IN"), hint: plural(stats.subjects, "subject") },
        ]}
        aside={<ProgressRing value={stats.attendance_percent} label="Attendance" size={76} color={theme?.primary ?? "var(--primary-dark)"} />}
      />

      {(
        <div className="flex">
        <Segmented
          label="Institution tabs"
          items={[
            { key: "overview", href: base, on: tab === "overview", label: "Overview" },
            { key: "settings", href: `${base}?tab=settings`, on: tab === "settings", label: "Settings" },
            ...(direct ? [] : [{ key: "admins", href: `${base}?tab=admins`, on: tab === "admins", label: "Admins", count: admins.length + (managers?.length ?? 0) }]),
            ...(branches ? [{ key: "branches", href: `${base}?tab=branches`, on: tab === "branches", label: "Branches", count: branches.branches.length }] : []),
          ]}
        />
        </div>
      )}

      {!direct && tab === "admins" ? (
        <div className="grid gap-6 [&>*]:min-w-0 xl:grid-cols-2">
          <SchoolAdmins schoolId={s.id} admins={admins} />
          {managers && (
            <Panel
              flush
              title="Branch managers"
              subtitle={managers.length ? `${plural(managers.length, "account")} · each runs one branch` : (s.max_branches ?? 1) > 1 ? "None yet" : "Single-location plan"}
            >
              {managers.length ? (
                <ul className="divide-y divide-line">
                  {managers.map((m) => (
                    <li key={m.id} className="flex items-start gap-3 px-5 py-4">
                      <Initials name={m.name} className="size-9 text-xs" />
                      <div className="min-w-0 flex-1">
                        <p className="flex flex-wrap items-center justify-between gap-2">
                          <span className="truncate font-medium text-ink">{m.name}</span>
                          <StatusPill tone={tone(m.status)}><span className="capitalize">{m.status}</span></StatusPill>
                        </p>
                        <p className="truncate text-xs text-ink-2">{m.email ?? "—"}</p>
                        {m.phone && <p className="truncate text-xs text-ink-3">{m.phone}</p>}
                      </div>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="px-5 py-8 text-center text-sm text-ink-3">
                  {(s.max_branches ?? 1) > 1 ? "The Institution Admin adds branch managers from their dashboard (Users → Branch manager)." : "Branch managers come with multi-branch plans."}
                </p>
              )}
            </Panel>
          )}
        </div>
      ) : branches && tab === "branches" ? (
        <div className="max-w-3xl"><BranchManager schoolId={s.id} max={branches.max_branches} branches={branches.branches} /></div>
      ) : tab === "settings" ? (
        <ReadOnlyPanel title="Institution settings" subtitle={plans ? "Contact, plan, limits, syllabuses and logo." : "Contact, syllabuses and logo."} rows={rows}>
          <SchoolForm schoolId={s.id} direct={direct} money={money} plans={PLAN_KEYS} prices={options.plan_prices} initial={s} syllabi={options.syllabi} selected={options.selected} logo={logo} />
        </ReadOnlyPanel>
      ) : (
        <InstitutionOverview
          s={s}
          stats={stats}
          row={row}
          syllabi={chosen}
          admins={admins.length}
          managers={managers ? managers.length : null}
          branches={branches ? branches.branches.length : null}
          payments={payments}
          prices={options.plan_prices}
          money={money}
          base={base}
          canUsers={me.role === "super_admin"}
        />
      )}
    </div>
  );
}
