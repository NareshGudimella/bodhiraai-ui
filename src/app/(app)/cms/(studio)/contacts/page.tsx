import type { Metadata } from "next";
import { Pagination, toParams } from "@/components/list-tools";
import { EmptyState, PageHero, Panel, heroSecondary } from "@/components/kit";
import { cmsApi } from "@/lib/cms-api";
import { LeadCard, StatusTabs, statusCounts } from "../leads";
import { plural } from "../studio-ui";
import { requireRole } from "@/lib/dal";
import { LEADS } from "@/lib/roles";

export const metadata: Metadata = { title: "Contact Messages" };
const STATUSES = ["new", "read", "replied", "archived"] as const;

/** Legacy `cms.leads.contacts`. */
export default async function ContactsPage({ searchParams }: PageProps<"/cms/contacts">) {
  await requireRole(...LEADS);
  const params = toParams(await searchParams, ["status", "page"]);
  const status = params.get("status");
  const [{ data: messages, meta }, counts] = await Promise.all([cmsApi.contacts(params), statusCounts(STATUSES, cmsApi.contacts)]);
  const all = STATUSES.reduce((n, s) => n + (counts[s] ?? 0), 0);
  return (
    <div className="space-y-6">
      <PageHero
        eyebrow="Leads"
        title="Contact Messages"
        subtitle="From the website contact form"
        actions={
          // A route handler that answers with a file: a full request, not a client navigation.
          // eslint-disable-next-line @next/next/no-html-link-for-pages
          <a href="/app/website/contacts/export" className={heroSecondary}>⬇ Export CSV</a>
        }
        stats={[
          { label: "Messages", value: all.toLocaleString("en-IN") },
          { label: "New", value: counts.new ?? "—", hint: counts.new ? "waiting for a reply" : "inbox zero" },
          { label: "Replied", value: counts.replied ?? "—" },
          { label: "Archived", value: counts.archived ?? "—" },
        ]}
      />
      <Panel
        title={status ? `${status.charAt(0).toUpperCase()}${status.slice(1)} messages` : "All messages"}
        subtitle={plural(meta.total, "message")}
        action={<StatusTabs base="/app/website/contacts" statuses={STATUSES} active={status} counts={{ ...counts, "": all }} />}
        flush
      >
        {messages.length ? (
          <ul className="divide-y divide-line">
            {messages.map((m) => (
              <LeadCard
                key={m.id}
                kind="contacts"
                lead={m}
                statuses={STATUSES}
                lines={[`${m.name}${m.subject ? ` · ${m.subject}` : ""}`, [m.email, m.phone].filter(Boolean).join(" · "), m.message as string | null]}
              />
            ))}
          </ul>
        ) : <EmptyState icon="📥" title={`No messages${status ? ` marked ${status}` : ""}`} hint={status ? "Try another tab." : "Messages from the contact form show up here."} />}
      </Panel>
      <Pagination base="/app/website/contacts" params={params} page={meta.current_page} lastPage={meta.last_page} perPage={meta.per_page} total={meta.total} />
    </div>
  );
}
