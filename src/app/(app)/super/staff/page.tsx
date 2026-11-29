import type { Metadata } from "next";
import Link from "next/link";
import { EmptyState, PageHero, Panel, Segmented, StatusPill, heroPrimary, rowClass, rowLinkClass } from "@/components/kit";
import { Pagination, toParams } from "@/components/list-tools";
import { requireRole } from "@/lib/dal";
import { STAFF_ROLES, SUPER_ONLY } from "@/lib/roles";
import { toggleStaff } from "@/lib/super-actions";
import { superApi } from "@/lib/super-api";
import { mjY } from "@/lib/money";
import { LoginAsButton } from "@/components/login-as-button";
import { tone } from "../format";
import { ARROW, Initials, SearchForm, Toolbar, countOf, hrefWith } from "../institutions/list-parts";

export const metadata: Metadata = { title: "Staff" };

const BASE = "/app/staff";

/** not in legacy: platform staff accounts (content managers, sales, accounts, SEO), created by the super admin only. */
export default async function StaffPage({ searchParams }: PageProps<"/super/staff">) {
  await requireRole(...SUPER_ONLY);
  const params = toParams(await searchParams, ["role", "q", "page"]);
  const role = params.get("role") ?? "";
  const q = params.get("q") ?? "";
  const tabs: [string, string][] = [["", "All"], ...STAFF_ROLES];
  // Role counts keep the search (per_page=1 calls; only `meta.total` is read).
  const [{ staff, meta }, byRole] = await Promise.all([
    superApi.staff(params),
    Promise.all(tabs.map(([r]) => countOf(superApi.staff, params, { role: r }))),
  ]);
  const active = staff.filter((u) => u.status === "active").length;
  const filtered = !!(q || role);

  return (
    <div className="space-y-6">
      <PageHero
        eyebrow="Platform team"
        title="Staff"
        subtitle="Bodhira's own team accounts: content, sales, accounts and SEO. Only a super admin adds them."
        actions={<Link href="/app/staff/new" className={heroPrimary}>+ Add staff</Link>}
        stats={tabs.map(([r, label], i) => ({ label: r ? label : "Staff", value: byRole[i], hint: r ? (byRole[i] ? undefined : "nobody yet") : q ? "matching the search" : "team accounts" }))}
      />

      <Toolbar
        summary={
          <>
            <span><b className="font-semibold tabular-nums text-ink">{meta.total}</b> {meta.total === 1 ? "account" : "accounts"}{staff.length ? ` · ${active} active on this page` : ""}</span>
            {filtered && <Link href={BASE} className="font-medium text-brand hover:underline">Clear filters</Link>}
          </>
        }
      >
        <SearchForm action={BASE} value={q} label="Search staff" placeholder="Search name, email or phone…" keep={{ role }} />
        <Segmented label="Role" items={tabs.map(([r, label], i) => ({ key: r || "all", href: hrefWith(BASE, params, { role: r }), on: role === r, label, count: byRole[i] }))} />
      </Toolbar>

      <Panel flush title={role ? tabs.find(([r]) => r === role)?.[1] ?? "Staff" : "All staff"} subtitle="Open an account to change its role, contact or password.">
        {staff.length ? (
          <ul className="divide-y divide-line">
            {staff.map((u) => (
              <li key={u.id} className={rowClass}>
                <Initials name={u.name} />
                <div className="min-w-0 flex-1">
                  <Link href={`/app/staff/${u.public_id}`} className={rowLinkClass}>{u.name}</Link>
                  <p className="truncate text-xs text-ink-2">{u.email}{u.phone ? ` · ${u.phone}` : ""}</p>
                  <p className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-ink-3">
                    <span className="rounded-md bg-page px-1.5 py-0.5 font-medium text-ink-2 ring-1 ring-inset ring-line">{u.role_label}</span>
                    <span className={u.last_login_at ? "" : "font-medium text-warning"}>{u.last_login_at ? `Last sign-in ${mjY(u.last_login_at)}` : "Never signed in"}</span>
                  </p>
                </div>
                <StatusPill tone={tone(u.status)}><span className="capitalize">{u.status}</span></StatusPill>
                {u.status === "active" && <LoginAsButton id={u.id} name={u.name} back="/app/staff" />}
                <form action={toggleStaff.bind(null, u.id)} className="relative z-10">
                  <button className="rounded-md px-2 py-1 text-xs font-semibold text-brand ring-1 ring-inset ring-line transition hover:bg-primary-light">{u.status === "active" ? "Deactivate" : "Activate"}</button>
                </form>
                {ARROW}
              </li>
            ))}
          </ul>
        ) : filtered ? (
          <EmptyState icon="🔍" title="No staff accounts match" hint="Try another role or search." action={<Link href={BASE} className="text-sm font-medium text-brand hover:underline">Show all staff</Link>} />
        ) : (
          <EmptyState icon="🧑‍💼" title="No staff accounts yet" hint="Add content managers, sales, accounts or SEO people to share the work." action={<Link href="/app/staff/new" className={heroPrimary}>+ Add staff</Link>} />
        )}
      </Panel>
      {meta.last_page > 1 && <Pagination base={BASE} params={params} page={meta.current_page} lastPage={meta.last_page} perPage={meta.per_page} total={meta.total} />}
    </div>
  );
}
