"use client";

// 2026-11-30: loaded in the browser (not in legacy)

import { useSearchParams } from "next/navigation";
import { PageSkeleton, usePageData } from "@/components/browser-page";
import { Pagination } from "@/components/list-tools";
import { EmptyState, PageHero, Panel, heroSecondary } from "@/components/kit";
import type { PageMeta } from "@/lib/admin-api";
import type { Lead } from "@/lib/cms-api";
import { LeadCard, StatusTabs } from "../leads";
import { ReloadContext, pickParams, useStatusCounts } from "../studio-browser";
import { plural } from "../studio-ui";

const STATUSES = ["subscribed", "unsubscribed", "pending"] as const;

/** Legacy `cms.leads.subscribers`. */
export function SubscribersClient() {
  const params = pickParams(useSearchParams(), ["status", "page"]);
  const status = params.get("status");
  const r = usePageData<Lead[]>(
    "/cms/subscribers",
    Object.fromEntries(params),
    "the subscribers",
  );
  const tabs = useStatusCounts("/cms/subscribers", STATUSES);
  if (r.gate) return r.gate;
  if (!r.data || !tabs.counts) return <PageSkeleton />;
  const subscribers = r.data;
  const meta = r.meta as unknown as PageMeta;
  const counts = tabs.counts;
  const all = STATUSES.reduce((n, s) => n + (counts[s] ?? 0), 0);
  return (
    <ReloadContext
      value={() => {
        void r.reload();
        tabs.reload();
      }}
    >
      <div className="space-y-6">
        <PageHero
          eyebrow="Leads"
          title="Newsletter"
          subtitle="Footer sign-ups"
          actions={
            // A route handler that answers with a file: a full request, not a client navigation.
            <a href="/app/website/subscribers/export" className={heroSecondary}>
              ⬇ Export CSV
            </a>
          }
          stats={[
            { label: "Sign-ups", value: all.toLocaleString("en-IN") },
            {
              label: "Subscribed",
              value: counts.subscribed ?? "—",
              hint:
                all && counts.subscribed !== undefined
                  ? `${Math.round((counts.subscribed / all) * 100)}% of sign-ups`
                  : undefined,
            },
            { label: "Pending", value: counts.pending ?? "—" },
            { label: "Unsubscribed", value: counts.unsubscribed ?? "—" },
          ]}
        />
        <Panel
          title={
            status
              ? `${status.charAt(0).toUpperCase()}${status.slice(1)}`
              : "All sign-ups"
          }
          subtitle={plural(meta.total, "subscriber")}
          action={
            <StatusTabs
              base="/app/website/subscribers"
              statuses={STATUSES}
              active={status}
              counts={{ ...counts, "": all }}
            />
          }
          flush
        >
          {subscribers.length ? (
            <ul className="divide-y divide-line">
              {subscribers.map((s) => (
                <LeadCard
                  key={s.id}
                  kind="subscribers"
                  lead={s}
                  lines={[s.email as string, s.name as string | null]}
                />
              ))}
            </ul>
          ) : (
            <EmptyState
              icon="📰"
              title={`No subscribers${status ? ` marked ${status}` : " yet"}`}
              hint={
                status
                  ? "Try another tab."
                  : "Footer newsletter sign-ups show up here."
              }
            />
          )}
        </Panel>
        <Pagination
          base="/app/website/subscribers"
          params={params}
          page={meta.current_page}
          lastPage={meta.last_page}
          perPage={meta.per_page}
          total={meta.total}
        />
      </div>
    </ReloadContext>
  );
}
