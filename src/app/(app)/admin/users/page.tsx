import type { Metadata } from "next";
import Form from "next/form";
import Link from "next/link";
import { Avatar } from "@/components/avatar";
import { EmptyState, PageHero, Panel, Segmented, StatusPill, heroPrimary, rowLinkClass } from "@/components/kit";
import { Pagination, toParams } from "@/components/list-tools";
import { Select } from "@/components/select";
import { inputClass } from "@/components/form";
import { secondaryButtonClass } from "@/components/ui";
import { toggleUser } from "@/lib/admin-actions";
import { adminApi } from "@/lib/admin-api";
import { L } from "@/lib/input-limits";
import { ROLE_LABELS, type Role } from "@/lib/roles";
import { getCurrentUser } from "@/lib/dal";
import { ICONS, Icon, plural, searchInputClass } from "../admin-kit";

export const metadata: Metadata = { title: "Users" };

const ROLES: [string, string][] = [["student", "Students"], ["teacher", "Teachers"], ["parent", "Parents"], ["admin", "Institution Admins"], ["branch_manager", "Branch Managers"]];

export default async function AdminUsersPage({ searchParams }: PageProps<"/admin/users">) {
  const sp = await searchParams;
  const params = toParams(sp, ["role", "q", "branch_id", "page"]);
  const role = params.get("role") ?? "";
  const q = params.get("q") ?? "";
  const branchId = params.get("branch_id") ?? "";
  const me = await getCurrentUser();
  // Role tab counts: the same list query (search + branch) per role, one row each; only `meta.total` is read.
  const countFor = (r: string) => {
    const p = new URLSearchParams({ ...(r && { role: r }), ...(q && { q }), ...(branchId && { branch_id: branchId }), per_page: "1" });
    return adminApi.users(p).then((x) => x.meta.total, () => undefined);
  };
  const [{ users, meta }, branches, ...counts] = await Promise.all([
    adminApi.users(params),
    adminApi.branchOptions(me.role),
    countFor(""),
    ...ROLES.map(([r]) => countFor(r)),
  ]);
  const [all, ...byRole] = counts;
  const count = (r: string) => byRole[ROLES.findIndex(([k]) => k === r)];
  const href = (next: Record<string, string>) => {
    const p = new URLSearchParams({ ...(role && { role }), ...(q && { q }), ...(branchId && { branch_id: branchId }), ...next });
    for (const [k, v] of [...p]) if (!v) p.delete(k);
    return `/users${p.size ? `?${p}` : ""}`;
  };
  const roleLabel = ROLES.find(([k]) => k === role)?.[1].toLowerCase() ?? "users";
  const filtered = !!(q || branchId);
  const staff = (count("admin") ?? 0) + (count("branch_manager") ?? 0);

  return (
    <div className="space-y-6">
      <PageHero
        eyebrow="People"
        title="Users"
        subtitle="Students, teachers, parents and staff of your institution."
        actions={<Link href="/users/new" className={heroPrimary}>+ Add user</Link>}
        stats={[
          { label: "Students", value: count("student") ?? "—", hint: filtered ? "matching the filters" : "enrolled accounts" },
          { label: "Teachers", value: count("teacher") ?? "—" },
          { label: "Parents", value: count("parent") ?? "—" },
          { label: "Admins & managers", value: staff, hint: plural(all ?? 0, "user") + " in total" },
        ]}
      />

      <div className="space-y-3 rounded-2xl bg-card p-3 shadow-card ring-1 ring-line">
        <div className="flex flex-wrap items-center gap-2">
          <Form action="/users" role="search" className="flex min-w-60 flex-1 flex-wrap items-center gap-2">
            {role && <input type="hidden" name="role" value={role} />}
            <span className="relative min-w-52 flex-1">
              <Icon d={ICONS.search} className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-ink-3" />
              <input type="search" name="q" defaultValue={q} maxLength={L.search} placeholder="Name, email or phone" aria-label="Search users" className={searchInputClass} />
            </span>
            {!!branches.length && (
              <span className="w-48">
                <Select name="branch_id" defaultValue={branchId} aria-label="Branch" className={`${inputClass} py-1.5 text-sm`}>
                  <option value="">All branches</option>
                  {branches.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
                </Select>
              </span>
            )}
            <button className={`${secondaryButtonClass} py-1.5`}>Search</button>
          </Form>
        </div>
        <div className="flex overflow-x-auto">
          <Segmented label="Role" items={[["", "All"] as [string, string], ...ROLES].map(([v, label]) => ({
            key: v || "all", href: href({ role: v, page: "" }), on: role === v, label, count: v ? count(v) : all,
          }))} />
        </div>
        {filtered && (
          <div className="flex flex-wrap items-center gap-2 text-xs text-ink-3">
            {q && <Link href={href({ q: "", page: "" })} aria-label={`Remove search ${q}`} className="inline-flex items-center gap-1 rounded-full bg-primary-light px-2 py-0.5 font-medium text-ink-2 ring-1 ring-inset ring-line hover:bg-primary/30">“{q}” <span aria-hidden>×</span></Link>}
            {branchId && <Link href={href({ branch_id: "", page: "" })} aria-label="Remove branch filter" className="inline-flex items-center gap-1 rounded-full bg-primary-light px-2 py-0.5 font-medium text-ink-2 ring-1 ring-inset ring-line hover:bg-primary/30">{branches.find((b) => String(b.id) === branchId)?.name ?? "Branch"} <span aria-hidden>×</span></Link>}
            <Link href="/users" className="font-medium text-brand hover:underline">Reset</Link>
          </div>
        )}
      </div>

      <Panel
        title={role ? ROLES.find(([k]) => k === role)?.[1] : "All users"}
        subtitle={meta.total ? `Showing ${users.length} of ${plural(meta.total, roleLabel === "users" ? "user" : roleLabel.replace(/s$/, ""), roleLabel)}` : undefined}
        flush
      >
        {users.length ? (
          <ul className="divide-y divide-line">
            {users.map((u) => (
              <li key={u.id} className="group relative flex flex-wrap items-center gap-x-4 gap-y-2 px-5 py-3 transition hover:bg-primary-light/40">
                <Avatar name={u.name} src={u.avatar} size={40} />
                <div className="min-w-0 flex-1 basis-48">
                  <Link href={`/users/${u.public_id ?? u.id}`} className={`${rowLinkClass} block truncate`}>{u.name}</Link>
                  <p className="truncate text-xs text-ink-3">{u.email ?? u.phone ?? "No contact details"}</p>
                </div>
                <div className="flex flex-wrap items-center gap-1.5 text-xs">
                  <span className="rounded-full bg-primary-light px-2.5 py-0.5 font-medium text-ink-2 ring-1 ring-inset ring-line">{ROLE_LABELS[u.role as Role] ?? u.role}</span>
                  {u.grade && <span className="rounded-full bg-card px-2.5 py-0.5 font-medium text-ink-2 ring-1 ring-inset ring-line">Grade {u.grade}</span>}
                  {!!branches.length && <span className="rounded-full bg-card px-2.5 py-0.5 text-ink-3 ring-1 ring-inset ring-line">{u.branch?.name ?? "Whole institution"}</span>}
                </div>
                <StatusPill tone={u.status === "active" ? "success" : "neutral"}><span className="capitalize">{u.status}</span></StatusPill>
                <form action={toggleUser.bind(null, u.id)} className="relative z-10">
                  <button className="rounded-lg px-2.5 py-1 text-xs font-medium text-ink-2 ring-1 ring-line transition hover:bg-card hover:text-ink">
                    {u.status === "active" ? "Deactivate" : "Activate"}
                  </button>
                </form>
              </li>
            ))}
          </ul>
        ) : (
          <EmptyState
            icon="🔎"
            title={filtered || role ? `No ${roleLabel} match` : "No users yet"}
            hint={filtered || role ? "Try another role or clear the search." : "Add students, teachers and parents to get started."}
            action={filtered || role ? <Link href="/users" className={secondaryButtonClass}>Show all users</Link> : <Link href="/users/new" className={heroPrimary}>+ Add user</Link>}
          />
        )}
      </Panel>
      {meta.last_page > 1 && <Pagination base="/users" params={params} page={meta.current_page} lastPage={meta.last_page} total={meta.total} />}
    </div>
  );
}
