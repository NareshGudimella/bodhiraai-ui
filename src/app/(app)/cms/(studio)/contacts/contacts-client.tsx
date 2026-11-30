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

const STATUSES = ["new", "read", "replied", "archived"] as const;

/** Legacy `cms.leads.contacts`. */
export function ContactsClient() {
  const params = pickParams(useSearchParams(), ["status", "page"]);
  const status = params.get("status");
  const r = usePageData<Lead[]>(
    "/cms/contacts",
    Object.fromEntries(params),
    "the messages",
  );
  const tabs = useStatusCounts("/cms/contacts", STATUSES);
  if (r.gate) return r.gate;
  if (!r.data || !tabs.counts) return <PageSkeleton />;
  const messages = r.data;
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
          title="Contact Messages"
          subtitle="From the website contact form"
          actions={
            // A route handler that answers with a file: a full request, not a client navigation.
            <a href="/app/website/contacts/export" className={heroSecondary}>
              ⬇ Export CSV
            </a>
          }
          stats={[
            { label: "Messages", value: all.toLocaleString("en-IN") },
            {
              label: "New",
              value: counts.new ?? "—",
              hint: counts.new ? "waiting for a reply" : "inbox zero",
            },
            { label: "Replied", value: counts.replied ?? "—" },
            { label: "Archived", value: counts.archived ?? "—" },
          ]}
        />
        <Panel
          title={
            status
              ? `${status.charAt(0).toUpperCase()}${status.slice(1)} messages`
              : "All messages"
          }
          subtitle={plural(meta.total, "message")}
          action={
            <StatusTabs
              base="/app/website/contacts"
              statuses={STATUSES}
              active={status}
              counts={{ ...counts, "": all }}
            />
          }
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
                  lines={[
                    `${m.name}${m.subject ? ` · ${m.subject}` : ""}`,
                    [m.email, m.phone].filter(Boolean).join(" · "),
                    m.message as string | null,
                  ]}
                />
              ))}
            </ul>
          ) : (
            <EmptyState
              icon="📥"
              title={`No messages${status ? ` marked ${status}` : ""}`}
              hint={
                status
                  ? "Try another tab."
                  : "Messages from the contact form show up here."
              }
            />
          )}
        </Panel>
        <Pagination
          base="/app/website/contacts"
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
