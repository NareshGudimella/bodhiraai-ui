"use client";

import { useParams, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import { LoginAsButton } from "@/components/login-as-button";
import { BranchManager } from "@/components/branches/branch-manager";
import { ProgressRing } from "@/components/charts/ProgressRing";
import {
  Panel,
  PageHero,
  Segmented,
  StatusPill,
  Trail,
  heroPrimary,
  heroSecondary,
  type Chip,
} from "@/components/kit";
import { ModalButton } from "@/components/kit-dialog";
import { PageSkeleton, usePageData } from "@/components/browser-page";
import { BrowserApiError, browserApi } from "@/lib/browser-api";
import { mediaUrlBrowser } from "@/lib/media-browser";
import type { Branch, SchoolAdmin, SchoolRow, superApi } from "@/lib/super-api";
import type { Payment } from "@/lib/billing-api";
import { useBrowserData } from "@/lib/use-browser-data";
import { useShell } from "@/components/client-shell";
import { PLAN_KEYS } from "../../browser-kit";
import { syllabusLabel } from "@/lib/boards";
import { tone } from "../../format";
import { GrantForm } from "./grant-form";
import { InstitutionOverview } from "./overview";
import { SchoolAdmins } from "./school-admins";
import { ResetPasswordButton } from "@/components/reset-password";
import { SchoolForm } from "../school-form";
import { ReadOnlyPanel } from "../read-only-panel";
import { Initials, cap, plural } from "../list-parts";

const day = (iso: string | null | undefined) =>
  iso
    ? new Date(iso).toLocaleDateString("en-IN", {
        day: "numeric",
        month: "short",
        year: "numeric",
        timeZone: "Asia/Kolkata",
      })
    : null;
type Detail = Awaited<ReturnType<typeof superApi.school>>;
type Options = Awaited<ReturnType<typeof superApi.schoolFormOptions>>;
type Manager = Awaited<ReturnType<typeof superApi.users>>["users"][number];
const none = (s: string) => <span className="text-ink-3">{s}</span>;

/** 2026-11-30: loaded in the browser (not in legacy): the institution and its tabs. */
export function SchoolClient() {
  const router = useRouter();
  const { id = "" } = useParams<{ id: string }>();
  const sp = useSearchParams();
  const { user: me } = useShell();
  // Tabs (not in legacy, 2026-11-29): Overview, Settings (the edit form), Admins, Branches.
  const rawTab = sp.get("tab");
  const tab =
    rawTab === "branches" || rawTab === "admins" || rawTab === "settings"
      ? rawTab
      : "overview";
  const sReq = usePageData<Detail>(
    `/super/schools/${encodeURIComponent(id)}`,
    {},
    "the institution",
  );
  const school = sReq.data?.school;
  // Old numeric links go to the slug URL (the server version answered 308).
  useEffect(() => {
    if (school?.slug && /^\d+$/.test(id))
      router.replace(
        `/app/institutions/${encodeURIComponent(school.slug)}${tab === "overview" ? "" : `?tab=${tab}`}`,
      );
  }, [school?.slug, id, tab, router]);
  const direct = !!school?.is_direct;
  const billingRole = me?.role === "super_admin" || me?.role === "accounts";
  const ready = !!school && !!me;
  const sid = school?.id;
  const oReq = usePageData<Options>(
    ready ? "/super/schools/form-options" : null,
    { school: sid },
    "the institution",
  );
  const aReq = usePageData<SchoolAdmin[]>(
    ready ? `/super/schools/${sid}/admins` : null,
    {},
    "the institution",
  );
  const bReq = usePageData<{ max_branches: number; branches: Branch[] }>(
    ready && !direct ? `/super/schools/${sid}/branches` : null,
    {},
    "the institution",
  ); // Bodhira Direct has no branches (422)
  // Optional reads: a failure leaves the part out, as before. Branch managers come from the platform users list, which only super admins may read.
  const mReq = useBrowserData<Manager[]>(
    ready && !direct && me?.role === "super_admin" ? "/super/users" : null,
    { role: "branch_manager", school_id: sid, per_page: 100 },
  );
  // The list row carries counts, last sign-in and who added it (the code is unique, so it finds just this one).
  const rReq = useBrowserData<SchoolRow[]>(ready ? "/super/schools" : null, {
    q: school?.code,
    per_page: 5,
  });
  const pReq = useBrowserData<Payment[]>(
    ready && billingRole && !direct ? "/super/billing" : null,
    { school_id: sid },
  );
  const [note, setNote] = useState<string | null>(null);
  const reloadAll = () => {
    for (const q of [sReq, oReq, aReq, bReq, mReq, rReq, pReq]) void q.reload();
  };
  if (sReq.gate) return sReq.gate;
  if (!ready || !me || !school) return <PageSkeleton />;
  for (const q of [oReq, aReq, bReq]) if (q.gate && q.error) return q.gate;
  if (
    !oReq.data ||
    !aReq.data ||
    (!direct && !bReq.data) ||
    mReq.loading ||
    rReq.loading ||
    pReq.loading
  )
    return <PageSkeleton />;
  const { school: s, stats, admin_login_as: adminLoginAs } = sReq.data!;
  const options = oReq.data;
  const admins = aReq.data;
  const branches = direct ? null : bReq.data;
  const managers = mReq.data;
  const row = rReq.data?.find((x) => x.id === s.id);
  const payments = pReq.data;
  const money = me.role !== "sales"; // Sales gets no plan, caps, MRR, grants or toggle (not in legacy)
  const theme = s.settings?.theme;
  const logo = mediaUrlBrowser(s.logo);
  const plans = money && !direct;
  const location = [s.city, s.state, s.country].filter(Boolean).join(", ");
  const statusTone: Chip["tone"] =
    s.status === "active"
      ? "success"
      : s.status === "suspended"
        ? "danger"
        : "warning";
  const chosen = options.syllabi.filter((y) => options.selected.includes(y.id));

  const rows: [string, ReactNode][] = [
    ["Name", s.name],
    [
      "Code",
      <code key="c" className="text-[13px]">
        {s.code}
      </code>,
    ],
    ["Email", s.email ?? none("Not set")],
    ["Phone", s.phone ?? none("Not set")],
    ["Address", s.address ?? none("Not set")],
    ["Location", location || none("Not set")],
    ...(plans
      ? ([
          [
            "Plan",
            <span key="p" className="capitalize">
              {s.plan}
              {s.plan_expires_at && (
                <span className="normal-case text-ink-3">
                  {" "}
                  · until {day(s.plan_expires_at)}
                </span>
              )}
            </span>,
          ],
          [
            "Seats",
            `${s.max_teachers ?? 0} teachers · ${s.max_students ?? 0} students`,
          ],
          [
            "Max branches",
            s.max_branches === 1
              ? "1 (single location)"
              : String(s.max_branches ?? 1),
          ],
        ] as [string, ReactNode][])
      : []),
    ...(money && s.ai_daily_token_limit !== undefined
      ? ([
          ["AI tokens / day", s.ai_daily_token_limit.toLocaleString("en-IN")],
        ] as [string, ReactNode][])
      : []),
    [
      "Syllabuses",
      chosen.length ? (
        <ul key="y" className="space-y-0.5">
          {chosen.map((y) => (
            <li key={y.id}>{syllabusLabel(y)}</li>
          ))}
        </ul>
      ) : (
        <span key="y" className="font-medium text-warning">
          None selected
        </span>
      ),
    ],
    [
      "Logo",
      logo ? (
        // eslint-disable-next-line @next/next/no-img-element -- signed media link
        <img
          key="l"
          src={logo}
          alt=""
          className="size-12 rounded-lg bg-card object-contain ring-1 ring-line"
        />
      ) : (
        none("No logo")
      ),
    ],
  ];

  const toggle = plans && (
    // not in legacy: Bodhira Direct can't be deactivated.
    <button
      type="button"
      onClick={() => {
        setNote(null);
        browserApi(`/super/schools/${s.id}/toggle`, { method: "POST" }).then(
          reloadAll,
          (e) =>
            setNote(
              e instanceof BrowserApiError
                ? e.message
                : "Could not change the status.",
            ),
        );
      }}
      className={heroSecondary}
    >
      {s.status === "active" ? "Deactivate" : "Activate"}
    </button>
  );
  const base = `/app/institutions/${s.slug ?? s.id}`;
  const loginAdmin =
    me.role === "super_admin"
      ? admins.find((a) => a.status === "active")
      : undefined;

  return (
    <div className="space-y-6">
      <title>{`${s.name} · Bodhira`}</title>
      {note && (
        <p
          role="alert"
          className="rounded-lg bg-danger-light px-3 py-2 text-sm font-medium text-danger"
        >
          {note}
        </p>
      )}
      <Trail
        items={[
          { href: "/app/institutions", label: "Institutions" },
          { href: base, label: s.name },
          ...(tab === "overview" ? [] : [{ label: cap(tab) }]),
        ]}
      />
      <PageHero
        eyebrow={direct ? "Bodhira Direct" : "Institution"}
        title={s.name}
        accent={theme?.primary}
        icon={
          logo ? (
            // eslint-disable-next-line @next/next/no-img-element -- signed media link
            <img
              src={logo}
              alt=""
              className="size-full rounded-2xl object-contain p-2"
            />
          ) : (
            s.name.slice(0, 1).toUpperCase()
          )
        }
        subtitle={
          direct
            ? "Holds self sign-up students. Billing is per student (individual plans), so it has no plan, seat limits or Institution Admin."
            : undefined
        }
        chips={[
          { label: s.code, tone: "outline" },
          ...(direct
            ? [{ label: "Bodhira Direct", tone: "brand" as const }]
            : []),
          ...(plans && s.plan
            ? [{ label: `${cap(s.plan)} plan`, tone: "brand" as const }]
            : []),
          { label: cap(s.status), tone: statusTone },
          ...(s.payment_due
            ? [{ label: "Not paid yet", tone: "danger" as const }]
            : []),
        ]}
        details={[
          ["Email", s.email ?? "—"],
          ["Phone", s.phone ?? "—"],
          ["Location", location || "—"],
          ["Member since", day(s.created_at) ?? "—"],
          ...(plans
            ? ([["Plan expires", day(s.plan_expires_at) ?? "No expiry"]] as [
                string,
                ReactNode,
              ][])
            : []),
        ]}
        actions={
          (plans || loginAdmin) && (
            <>
              {/* not in legacy (2026-11-29): sign in as the institution (its first active admin), super admins only. */}
              {loginAdmin && (
                <LoginAsButton
                  id={loginAdmin.id}
                  name={`${loginAdmin.name} (${s.name} admin)`}
                  back={base}
                  label="Login as institution"
                  className="!rounded-lg !px-3 !py-2 !text-sm"
                />
              )}
              {plans && toggle}
              {plans && (
                <ModalButton
                  label={s.payment_due ? "Mark as paid" : "Grant plan"}
                  title="Manual plan grant"
                  description="Use this for offline payments (wire transfer / cheque) or to comp a plan."
                  className={heroPrimary}
                  size="lg"
                >
                  <GrantForm
                    schoolId={s.id}
                    plans={PLAN_KEYS}
                    current={s.plan ?? "free"}
                    maxBranches={s.max_branches ?? 1}
                    onChanged={reloadAll}
                  />
                </ModalButton>
              )}
            </>
          )
        }
        stats={[
          {
            label: "Students",
            value: stats.students.toLocaleString("en-IN"),
            hint: direct
              ? "self sign-up"
              : money
                ? `of ${s.max_students} seats`
                : undefined,
          },
          {
            label: "Teachers",
            value: stats.teachers.toLocaleString("en-IN"),
            hint: direct || !money ? undefined : `of ${s.max_teachers} seats`,
          },
          { label: "Parents", value: stats.parents.toLocaleString("en-IN") },
          {
            label: "Classes",
            value: stats.classes.toLocaleString("en-IN"),
            hint: plural(stats.subjects, "subject"),
          },
        ]}
        aside={
          <ProgressRing
            value={stats.attendance_percent}
            label="Attendance"
            size={76}
            color={theme?.primary ?? "var(--primary-dark)"}
          />
        }
      />

      {
        <div className="flex">
          <Segmented
            label="Institution tabs"
            items={[
              {
                key: "overview",
                href: base,
                on: tab === "overview",
                label: "Overview",
              },
              {
                key: "settings",
                href: `${base}?tab=settings`,
                on: tab === "settings",
                label: "Settings",
              },
              ...(direct
                ? []
                : [
                    {
                      key: "admins",
                      href: `${base}?tab=admins`,
                      on: tab === "admins",
                      label: "Admins",
                      count: admins.length + (managers?.length ?? 0),
                    },
                  ]),
              ...(branches
                ? [
                    {
                      key: "branches",
                      href: `${base}?tab=branches`,
                      on: tab === "branches",
                      label: "Branches",
                      count: branches.branches.length,
                    },
                  ]
                : []),
            ]}
          />
        </div>
      }

      {!direct && tab === "admins" ? (
        <div className="grid gap-6 [&>*]:min-w-0 xl:grid-cols-2">
          <SchoolAdmins
            schoolId={s.id}
            admins={admins}
            loginAsBack={
              me.role === "super_admin" ? `${base}?tab=admins` : undefined
            }
            canReset={me.role === "super_admin"}
            onChanged={reloadAll}
          />
          {managers && (
            <Panel
              flush
              title="Branch managers"
              subtitle={
                managers.length
                  ? `${plural(managers.length, "account")} · each runs one branch`
                  : (s.max_branches ?? 1) > 1
                    ? "None yet"
                    : "Single-location plan"
              }
            >
              {managers.length ? (
                <ul className="divide-y divide-line">
                  {managers.map((m) => (
                    <li key={m.id} className="flex items-start gap-3 px-5 py-4">
                      <Initials name={m.name} className="size-9 text-xs" />
                      <div className="min-w-0 flex-1">
                        <p className="flex flex-wrap items-center justify-between gap-2">
                          <span className="truncate font-medium text-ink">
                            {m.name}
                          </span>
                          <StatusPill tone={tone(m.status)}>
                            <span className="capitalize">{m.status}</span>
                          </StatusPill>
                        </p>
                        <p className="truncate text-xs text-ink-2">
                          {m.email ?? "—"}
                        </p>
                        {m.phone && (
                          <p className="truncate text-xs text-ink-3">
                            {m.phone}
                          </p>
                        )}
                        {/* not in legacy (2026-11-29): the panel only loads for super admins. */}
                        <div className="mt-2 flex flex-wrap items-center gap-1.5">
                          {/* not in legacy (2026-12-05): reset link or temporary password, as for the institution admins. */}
                          <ResetPasswordButton user={m} onDone={reloadAll} className="rounded-md px-2 py-1 text-xs font-semibold text-brand ring-1 ring-inset ring-line transition hover:bg-primary-light" />
                          {m.status === "active" && (
                            <LoginAsButton
                              id={m.id}
                              name={`${m.name} (${s.name} branch manager)`}
                              back={`${base}?tab=admins`}
                            />
                          )}
                        </div>
                      </div>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="px-5 py-8 text-center text-sm text-ink-3">
                  {(s.max_branches ?? 1) > 1
                    ? "The Institution Admin adds branch managers from their dashboard (Users → Branch manager)."
                    : "Branch managers come with multi-branch plans."}
                </p>
              )}
            </Panel>
          )}
        </div>
      ) : branches && tab === "branches" ? (
        <BranchManager
          schoolId={s.id}
          max={branches.max_branches}
          branches={branches.branches}
          canDelete={me.role === "super_admin"}
          onChanged={reloadAll}
        />
      ) : tab === "settings" ? (
        <div className="space-y-6">
          <ReadOnlyPanel
            title="Institution settings"
            subtitle={
              plans
                ? "Contact, plan, limits, syllabuses and logo."
                : "Contact, syllabuses and logo."
            }
            rows={rows}
          >
            <SchoolForm
              schoolId={s.id}
              direct={direct}
              money={money}
              plans={PLAN_KEYS}
              prices={options.plan_prices}
              limits={options.plan_limits}
              initial={s}
              syllabi={options.syllabi}
              selected={options.selected}
              logo={logo}
              onSaved={reloadAll}
            />
          </ReadOnlyPanel>
          {adminLoginAs !== undefined && !direct && (
            <LoginAsSetting
              schoolId={s.id}
              on={adminLoginAs}
              onChanged={reloadAll}
            />
          )}
        </div>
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

/** not in legacy (2026-11-29): whether this institution's admins may "Login as" their branch managers. */
function LoginAsSetting({
  schoolId,
  on,
  onChanged,
}: {
  schoolId: number;
  on: boolean;
  onChanged: () => void;
}) {
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(
    null,
  );
  const change = () =>
    browserApi(`/super/schools/${schoolId}/login-as`, {
      method: "PATCH",
      body: { enabled: !on },
    }).then(
      (r) => {
        setMessage({ ok: true, text: r.message ?? "Saved." });
        onChanged();
      },
      (e) =>
        setMessage({
          ok: false,
          text:
            e instanceof BrowserApiError
              ? e.message
              : "Could not change Login as.",
        }),
    );
  return (
    <Panel title="Login as for institution admins" subtitle="Security">
      <div className="flex flex-wrap items-start gap-4">
        <div className="min-w-60 flex-1 space-y-1.5 text-sm text-ink-2">
          <p className="flex items-center gap-2">
            <span className="font-medium text-ink">Status</span>
            <StatusPill tone={on ? "success" : "neutral"}>
              {on ? "On" : "Off"}
            </StatusPill>
          </p>
          <p>
            When on, this institution&apos;s admins can sign in as their own
            branch managers from the Branches page, to see and fix what they
            see.
          </p>
          <p className="text-xs text-ink-3">
            Sessions last up to 1 hour, show a banner with &ldquo;Return to my
            account&rdquo;, and every use is recorded in the audit log. Never
            other roles, other institutions or inactive accounts.
          </p>
          {message && (
            <p
              role={message.ok ? "status" : "alert"}
              className={`text-xs font-medium ${message.ok ? "text-success" : "text-danger"}`}
            >
              {message.text}
            </p>
          )}
        </div>
        <button
          type="button"
          onClick={() => void change()}
          className={on ? heroSecondary : heroPrimary}
        >
          {on ? "Turn off" : "Turn on"}
        </button>
      </div>
    </Panel>
  );
}
