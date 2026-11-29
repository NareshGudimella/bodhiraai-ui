import Link from "next/link";
import type { ReactNode } from "react";
import { ProgressRing } from "@/components/charts/ProgressRing";
import { DetailList, Panel, StatusPill } from "@/components/kit";
import type { Payment } from "@/lib/billing-api";
import { syllabusLabel } from "@/lib/boards";
import { paise } from "@/lib/money";
import type { SchoolRow } from "@/lib/super-api";
import { inr } from "../../format";
import { Expiry, PlanBadge, SeatBar, ago } from "../institution-parts";
import { plural } from "../list-parts";

type School = {
  id: number; slug?: string; name: string; code: string; email: string | null; phone: string | null; address: string | null;
  city: string | null; state: string | null; country: string | null; plan?: string; plan_expires_at?: string | null;
  max_students?: number; max_teachers?: number; max_branches?: number; ai_daily_token_limit?: number;
  created_at: string | null; logo: string | null; settings: { theme?: Record<string, string> } | null; is_direct?: boolean;
};
type Stats = { students: number; teachers: number; parents: number; classes: number; subjects: number; attendance_percent: number; avg_quiz_percent: number; mrr?: number };
type SyllabusOpt = { id: number; board: string; grade: string; name: string; academic_year?: string | null; term?: string | null };

const day = (iso?: string | null) => (iso ? new Date(iso).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" }) : null);
const muted = (s: string) => <span className="text-ink-3">{s}</span>;

/**
 * not in legacy layout (2026-11-29): the institution page's Overview tab. Everything here comes from data the page
 * already loads plus the list row (counts, last sign-in, who added it) and, for money roles, its payments.
 */
export function InstitutionOverview({ s, stats, row, syllabi, admins, managers, branches, payments, prices, money, base, canUsers }: {
  s: School; stats: Stats; row?: SchoolRow; syllabi: SyllabusOpt[]; admins: number; managers: number | null;
  branches: number | null; payments: Payment[] | null; prices?: Record<string, number>; money: boolean; base: string;
  /** The platform users pages are super-admin only; others see counts without links there. */
  canUsers: boolean;
}) {
  const direct = !!s.is_direct;
  const plans = money && !direct;
  const location = [s.address, s.city, s.state, s.country].filter(Boolean).join(", ");
  const users = (role: string) => (canUsers ? `/app/users/${role}?school_id=${s.id}` : null);

  // Setup checklist with the place to fix each item.
  const checks: [string, boolean, ReactNode][] = direct ? [] : [
    ["Institution Admin", admins > 0, <Link key="a" href={`${base}?tab=admins`} className="font-medium text-brand hover:underline">Add admin</Link>],
    ["Syllabuses selected", syllabi.length > 0, <Link key="s" href={`${base}?tab=settings`} className="font-medium text-brand hover:underline">Choose</Link>],
    ["Contact email and phone", !!(s.email && s.phone), <Link key="c" href={`${base}?tab=settings`} className="font-medium text-brand hover:underline">Edit</Link>],
    ["Logo and theme", !!s.logo, <Link key="l" href={`${base}?tab=settings`} className="font-medium text-brand hover:underline">Upload</Link>],
    ["Students enrolled", stats.students > 0, <span key="st" className="text-ink-3">The admin adds them</span>],
    ["Classes created", stats.classes > 0, <span key="cl" className="text-ink-3">The admin creates them</span>],
  ];
  const done = checks.filter(([, ok]) => ok).length;

  const people: [string, number, string | null, string?][] = [
    ["Students", stats.students, direct ? "/app/individual-students" : users("students"), plans && s.max_students ? `of ${s.max_students.toLocaleString("en-IN")} seats` : undefined],
    ["Teachers", stats.teachers, direct ? null : users("teachers"), plans && s.max_teachers ? `of ${s.max_teachers.toLocaleString("en-IN")} seats` : undefined],
    ["Parents", stats.parents, users("parents")],
    ...(direct ? [] : ([["Institution admins", admins, `${base}?tab=admins`]] as [string, number, string][])),
    ...(managers !== null ? ([["Branch managers", managers, `${base}?tab=admins`]] as [string, number, string][]) : []),
  ];

  return (
    <div className="grid gap-6 [&>*]:min-w-0 lg:grid-cols-2 2xl:grid-cols-3">
      {!direct && (
        <Panel title="Setup" subtitle={done === checks.length ? "Everything is in place." : `${done} of ${checks.length} done. Next: ${checks.find(([, ok]) => !ok)![0].toLowerCase()}.`}>
          <div className="mb-4 h-2 overflow-hidden rounded-full bg-primary-light">
            <div className={`h-full rounded-full ${done === checks.length ? "bg-success" : "bg-warning"}`} style={{ width: `${(done / checks.length) * 100}%` }} />
          </div>
          <ul className="space-y-2.5 text-sm">
            {checks.map(([label, ok, fix]) => (
              <li key={label} className="flex items-center gap-3">
                <span aria-hidden className={`grid size-5 shrink-0 place-items-center rounded-full text-[11px] font-bold ${ok ? "bg-success text-white" : "bg-card text-ink-3 ring-1 ring-line"}`}>{ok ? "✓" : ""}</span>
                <span className={`min-w-0 flex-1 ${ok ? "text-ink" : "text-ink-2"}`}>{label}<span className="sr-only">{ok ? " (done)" : " (to do)"}</span></span>
                {!ok && <span className="shrink-0 text-xs">{fix}</span>}
              </li>
            ))}
          </ul>
        </Panel>
      )}

      {plans && (
        <Panel title="Plan and billing" subtitle={s.plan_expires_at ? undefined : "No end date"} action={<PlanBadge plan={s.plan ?? "free"} />}>
          <div className="flex items-end justify-between gap-4">
            <div>
              <p className="text-3xl font-semibold tracking-tight text-ink">{prices?.[s.plan ?? "free"] ? inr(prices[s.plan ?? "free"]) : "Free"}</p>
              <p className="text-xs text-ink-3">{prices?.[s.plan ?? "free"] ? "per month (list price)" : "no charge"}</p>
            </div>
            {stats.mrr !== undefined && (
              <div className="text-right">
                <p className="text-[11px] text-ink-3">MRR</p>
                <p className="text-lg font-semibold tabular-nums text-ink">{inr(stats.mrr)}</p>
              </div>
            )}
          </div>
          {s.plan_expires_at && <p className="mt-2 text-sm"><Expiry date={s.plan_expires_at} /></p>}
          <div className="mt-4 space-y-3">
            <SeatBar label="Student seats" used={stats.students} max={s.max_students} />
            <SeatBar label="Teacher seats" used={stats.teachers} max={s.max_teachers} />
            {branches !== null && <SeatBar label="Branches" used={branches} max={s.max_branches} />}
            {s.ai_daily_token_limit !== undefined && (
              <p className="flex justify-between text-[11px] text-ink-3"><span>AI tokens per day</span><b className="font-semibold tabular-nums text-ink">{s.ai_daily_token_limit.toLocaleString("en-IN")}</b></p>
            )}
          </div>
          {payments && (
            <div className="mt-5 border-t border-line pt-4">
              <p className="mb-2 flex items-center justify-between text-xs font-semibold uppercase tracking-wide text-ink-3">
                <span>Recent payments</span>
                <Link href="/app/payments" className="normal-case tracking-normal text-brand hover:underline">All payments</Link>
              </p>
              {payments.length ? (
                <ul className="space-y-2 text-sm">
                  {payments.slice(0, 4).map((p) => (
                    <li key={p.id} className="flex items-center justify-between gap-3">
                      <span className="min-w-0">
                        <span className="block font-medium tabular-nums text-ink">{paise(p.amount_paise)} <span className="font-normal capitalize text-ink-3">· {p.plan}</span></span>
                        <span className="block text-[11px] text-ink-3">{day(p.created_at)} · {p.gateway}</span>
                      </span>
                      <StatusPill tone={p.status === "paid" ? "success" : p.status === "failed" ? "danger" : "warning"}><span className="capitalize">{p.status}</span></StatusPill>
                    </li>
                  ))}
                </ul>
              ) : <p className="text-sm text-ink-3">No payments yet.</p>}
            </div>
          )}
        </Panel>
      )}

      <Panel title="People" subtitle={`${plural(stats.students + stats.teachers + stats.parents, "account")} in learning roles`} flush>
        <ul className="divide-y divide-line">
          {people.map(([label, n, href, hint]) => {
            const body = (
              <>
                <span className="min-w-0 flex-1">
                  <span className="block text-sm text-ink">{label}</span>
                  {hint && <span className="block text-[11px] text-ink-3">{hint}</span>}
                </span>
                <span className={`text-lg font-semibold tabular-nums ${n === 0 && label !== "Branch managers" ? "text-warning" : "text-ink"}`}>{n.toLocaleString("en-IN")}</span>
                {href && <span aria-hidden className="text-ink-3">›</span>}
              </>
            );
            return (
              <li key={label}>
                {href ? <Link href={href} className="flex items-center gap-3 px-5 py-3 transition hover:bg-primary-light/40">{body}</Link> : <div className="flex items-center gap-3 px-5 py-3">{body}</div>}
              </li>
            );
          })}
        </ul>
      </Panel>

      <Panel title="Learning" subtitle={`${plural(stats.classes, "class", "classes")} · ${plural(stats.subjects, "subject")}`}>
        <div className="flex items-center justify-around gap-4">
          <ProgressRing value={stats.attendance_percent} label="Attendance" size={84} />
          <ProgressRing value={stats.avg_quiz_percent} label="Test average" size={84} color="var(--success)" />
        </div>
        <div className="mt-5 border-t border-line pt-4">
          <p className="mb-2 flex items-center justify-between text-xs font-semibold uppercase tracking-wide text-ink-3">
            <span>Syllabuses · {syllabi.length}</span>
            <Link href={`${base}?tab=settings`} className="normal-case tracking-normal text-brand hover:underline">Change</Link>
          </p>
          {syllabi.length ? (
            <div className="flex flex-wrap gap-1.5">
              {syllabi.map((y) => (
                <span key={y.id} className="rounded-md bg-page px-2 py-1 text-xs text-ink-2 ring-1 ring-inset ring-line">{syllabusLabel(y)}</span>
              ))}
            </div>
          ) : <p className="text-sm font-medium text-warning">{direct ? "Students pick their own syllabus." : "None selected yet."}</p>}
        </div>
      </Panel>

      <Panel title="Record" subtitle="Contact details and history.">
        <DetailList
          items={[
            ["Code", <code key="c" className="text-[13px]">{s.code}</code>],
            ["Email", s.email ? <a key="e" href={`mailto:${s.email}`} className="hover:underline">{s.email}</a> : muted("Not set")],
            ["Phone", s.phone ? <a key="p" href={`tel:${s.phone}`} className="hover:underline">{s.phone}</a> : muted("Not set")],
            ["Address", location || muted("Not set")],
            ["Added", <span key="a">{day(s.created_at) ?? "—"}{row?.created_by_name ? <span className="text-ink-3"> by {row.created_by_name}</span> : null}</span>],
            ["Last sign-in", row?.last_active_at ? <span key="l">{ago(row.last_active_at)} <span className="text-ink-3">({day(row.last_active_at)})</span></span> : muted("Nobody has signed in yet")],
          ]}
        />
        {s.settings?.theme && (
          <div className="mt-4 border-t border-line pt-4">
            <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-ink-3">Theme from the logo</p>
            <ul className="flex flex-wrap gap-2" aria-label="Theme colours">
              {Object.entries(s.settings.theme).map(([k, c]) => (
                <li key={k} title={`${k.replace(/_/g, " ")} ${c}`}><span className="block size-7 rounded-lg ring-1 ring-line" style={{ background: c }} /></li>
              ))}
            </ul>
          </div>
        )}
      </Panel>
    </div>
  );
}
