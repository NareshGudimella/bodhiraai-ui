import Link from "next/link";
import type { ReactNode } from "react";
import { EmptyState, PageHero, Panel, StatusPill, Trail, heroPrimary, type Chip } from "@/components/kit";
import { ModalButton } from "@/components/kit-dialog";
import { LoginAsButton } from "@/components/login-as-button";
import { unlinkUser } from "@/lib/admin-actions";
import { adminApi } from "@/lib/admin-api";
import { idSeg } from "@/lib/api-path";
import { requireRole } from "@/lib/dal";
import { mjY, paise } from "@/lib/money";
import { STAFF_ALL } from "@/lib/roles";
import { superApi } from "@/lib/super-api";
import { LinkForm } from "../../../admin/people/link-form";
import { since, studentView } from "../../../admin/people/insights";
import { Initials, cap, plural } from "../../institutions/list-parts";

const SUB_TONE: Record<string, Chip["tone"]> = { active: "success", trialing: "brand", past_due: "warning", cancelled: "neutral", canceled: "neutral", expired: "danger" };
const day = (iso: string | null | undefined) => (iso ? new Date(iso).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" }) : null);
const muted = (s: string) => <span className="text-ink-3">{s}</span>;
/** "individual_basic" → "Individual Basic". */
const planName = (key: string) => key.split("_").map((w) => w.charAt(0).toUpperCase() + w.slice(1)).join(" ");

/**
 * An individual student (Bodhira Direct). not in legacy (2026-11-29): the whole student, not just
 * parent links: profile, subscription history, invoices (super admin and accounts), learning
 * activity, parents, and Login as for the super admin.
 */
export default async function DirectStudentPage({ params }: PageProps<"/super/direct-students/[id]">) {
  const me = await requireRole(...STAFF_ALL);
  const { id } = await params;
  const [u, { links, linkable }] = await Promise.all([superApi.directStudent(id), adminApi.links(idSeg(id))]);
  const sub = u.subscription;
  const view = u.insights ? studentView(u.insights) : null;
  const link = (cls: string) => (
    <ModalButton label="+ Link parent" title="Link a parent" description={`Choose a parent to link to ${u.name}.`} className={cls}>
      <LinkForm userId={u.id} otherKey="parent_id" options={linkable} />
    </ModalButton>
  );
  const details: [string, ReactNode][] = [
    ["Email", u.email ?? muted("Not set")],
    ["Phone", u.phone ?? muted("Not set")],
    ["Syllabus", u.syllabus ? `${u.syllabus.name}` : muted("Not chosen")],
    ["Joined", day(u.created_at) ?? "—"],
    ["Last sign-in", since(u.last_login_at) ?? muted("Never")],
  ];
  return (
    <div className="space-y-6">
      <Trail items={[{ href: "/app/individual-students", label: "Individual students" }, { label: u.name }]} />
      <PageHero
        eyebrow="Individual student"
        title={u.name}
        icon={u.name.slice(0, 1).toUpperCase()}
        chips={[
          { label: "Bodhira Direct", tone: "brand" },
          { label: cap(u.status), tone: u.status === "active" ? "success" : "warning" },
          ...(u.grade ? [{ label: `Grade ${u.grade}`, tone: "neutral" as const }] : []),
          ...(sub ? [{ label: `${planName(sub.plan)} · ${cap(sub.status.replace("_", " "))}`, tone: SUB_TONE[sub.status] ?? "neutral" }] : [{ label: "No subscription", tone: "warning" as const }]),
        ]}
        details={details}
        actions={
          <>
            {me.role === "super_admin" && u.status === "active" && <LoginAsButton id={u.id} name={u.name} back={`/app/individual-students/${u.id}`} label="Login as student" />}
            {linkable.length > 0 && link(heroPrimary)}
          </>
        }
        stats={[
          { label: "Subscription", value: sub ? planName(sub.plan) : "None", hint: sub ? (sub.status === "trialing" && sub.trial_ends_at ? `trial ends ${day(sub.trial_ends_at)}` : sub.current_period_end ? `renews ${day(sub.current_period_end)}` : cap(sub.status)) : "never subscribed" },
          ...(view ? view.stats.slice(0, 2) : []),
          { label: "Parents", value: links.length, hint: links.length ? "linked" : "none linked yet" },
        ]}
      />

      <div className="grid gap-6 [&>*]:min-w-0 xl:grid-cols-[minmax(0,1fr)_380px]">
        <div className="space-y-6">
          {view ? view.main : <Panel><EmptyState icon="📊" title="No learning activity yet" /></Panel>}
        </div>

        <div className="space-y-6">
          <Panel title="Subscription" subtitle={u.subscriptions.length ? plural(u.subscriptions.length, "subscription") : undefined} flush>
            {u.subscriptions.length ? (
              <ul className="divide-y divide-line">
                {u.subscriptions.map((x, i) => (
                  <li key={x.public_id} className="flex items-center gap-3 px-5 py-3">
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-medium text-ink">{planName(x.plan)}{i === 0 && <span className="ml-2 text-xs font-normal text-ink-3">latest</span>}</p>
                      <p className="text-xs text-ink-3">
                        Started {day(x.created_at) ?? "—"}
                        {x.trial_ends_at && x.status === "trialing" ? ` · trial ends ${day(x.trial_ends_at)}` : x.current_period_end ? ` · until ${day(x.current_period_end)}` : ""}
                      </p>
                    </div>
                    <StatusPill tone={x.status === "active" ? "success" : x.status === "trialing" || x.status === "past_due" ? "warning" : "neutral"}>{cap(x.status.replace("_", " "))}</StatusPill>
                  </li>
                ))}
              </ul>
            ) : <p className="px-5 py-6 text-center text-sm text-ink-3">Never subscribed.</p>}
          </Panel>

          {u.invoices && (
            <Panel title="Invoices" subtitle={u.invoices.length ? `${plural(u.invoices.length, "invoice")} · ${paise(u.invoices.filter((i) => i.status === "paid").reduce((n, i) => n + i.total_paise, 0), 0)} paid` : undefined} flush
              action={<Link href={`/app/invoices?q=${encodeURIComponent(u.email ?? u.name)}`} className="text-sm font-medium text-primary-dark hover:underline">All →</Link>}>
              {u.invoices.length ? (
                <ul className="divide-y divide-line">
                  {u.invoices.map((i) => (
                    <li key={i.id} className="flex items-center gap-3 px-5 py-3">
                      <div className="min-w-0 flex-1">
                        <p className="font-mono text-sm text-ink">{i.number}</p>
                        <p className="text-xs text-ink-3">{[i.plan_name, i.cycle, mjY(i.issued_at)].filter(Boolean).join(" · ")}</p>
                      </div>
                      <span className="text-sm font-medium tabular-nums text-ink">{paise(i.total_paise, 0)}</span>
                      <StatusPill tone={i.status === "paid" ? "success" : i.status === "void" ? "neutral" : "warning"}>{cap(i.status)}</StatusPill>
                    </li>
                  ))}
                </ul>
              ) : <p className="px-5 py-6 text-center text-sm text-ink-3">No invoices yet.</p>}
            </Panel>
          )}

          <Panel flush title="Parents" subtitle={links.length ? `${plural(links.length, "parent")} linked` : "Parents linked to this student."} action={linkable.length > 0 && link("text-sm font-medium text-primary-dark hover:underline")}>
            {links.length ? (
              <ul className="divide-y divide-line">
                {links.map((l) => (
                  <li key={l.id} className="flex items-center gap-3 px-5 py-3.5">
                    <Initials name={l.name} className="size-9 text-xs" />
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-medium text-ink">{l.name}</p>
                      <p className="text-xs text-ink-3">{[l.pivot.relation && cap(l.pivot.relation), cap(l.role)].filter(Boolean).join(" · ")}</p>
                    </div>
                    <form action={unlinkUser.bind(null, u.id, l.id)}>
                      <button className="rounded-md px-2 py-1 text-xs font-medium text-ink-2 ring-1 ring-inset ring-line transition hover:bg-danger-light hover:text-danger">Unlink</button>
                    </form>
                  </li>
                ))}
              </ul>
            ) : (
              <EmptyState
                icon="👪"
                title="No parents linked yet"
                hint={linkable.length ? "Link a parent to this student." : "No parent is available to link. A parent with no institution, or already in Bodhira Direct, can be linked."}
              />
            )}
          </Panel>
        </div>
      </div>
    </div>
  );
}
