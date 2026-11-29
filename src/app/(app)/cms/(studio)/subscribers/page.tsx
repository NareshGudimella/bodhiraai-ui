import type { Metadata } from "next";
import { Pagination, toParams } from "@/components/list-tools";
import { EmptyState, PageHero, Panel, heroSecondary } from "@/components/kit";
import { cmsApi } from "@/lib/cms-api";
import { LeadCard, StatusTabs, statusCounts } from "../leads";
import { plural } from "../studio-ui";
import { requireRole } from "@/lib/dal";
import { LEADS } from "@/lib/roles";

export const metadata: Metadata = { title: "Newsletter" };
const STATUSES = ["subscribed", "unsubscribed", "pending"] as const;

/** Legacy `cms.leads.subscribers`. */
export default async function SubscribersPage({ searchParams }: PageProps<"/cms/subscribers">) {
  await requireRole(...LEADS);
  const params = toParams(await searchParams, ["status", "page"]);
  const status = params.get("status");
  const [{ data: subscribers, meta }, counts] = await Promise.all([cmsApi.subscribers(params), statusCounts(STATUSES, cmsApi.subscribers)]);
  const all = STATUSES.reduce((n, s) => n + (counts[s] ?? 0), 0);
  return (
    <div className="space-y-6">
      <PageHero
        eyebrow="Leads"
        title="Newsletter"
        subtitle="Footer sign-ups"
        actions={
          // A route handler that answers with a file: a full request, not a client navigation.
          // eslint-disable-next-line @next/next/no-html-link-for-pages
          <a href="/app/website/subscribers/export" className={heroSecondary}>⬇ Export CSV</a>
        }
        stats={[
          { label: "Sign-ups", value: all.toLocaleString("en-IN") },
          { label: "Subscribed", value: counts.subscribed ?? "—", hint: all && counts.subscribed !== undefined ? `${Math.round((counts.subscribed / all) * 100)}% of sign-ups` : undefined },
          { label: "Pending", value: counts.pending ?? "—" },
          { label: "Unsubscribed", value: counts.unsubscribed ?? "—" },
        ]}
      />
      <Panel
        title={status ? `${status.charAt(0).toUpperCase()}${status.slice(1)}` : "All sign-ups"}
        subtitle={plural(meta.total, "subscriber")}
        action={<StatusTabs base="/app/website/subscribers" statuses={STATUSES} active={status} counts={{ ...counts, "": all }} />}
        flush
      >
        {subscribers.length ? (
          <ul className="divide-y divide-line">
            {subscribers.map((s) => <LeadCard key={s.id} kind="subscribers" lead={s} lines={[s.email as string, s.name as string | null]} />)}
          </ul>
        ) : <EmptyState icon="📰" title={`No subscribers${status ? ` marked ${status}` : " yet"}`} hint={status ? "Try another tab." : "Footer newsletter sign-ups show up here."} />}
      </Panel>
      <Pagination base="/app/website/subscribers" params={params} page={meta.current_page} lastPage={meta.last_page} perPage={meta.per_page} total={meta.total} />
    </div>
  );
}
