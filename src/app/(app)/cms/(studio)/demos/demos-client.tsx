"use client";

// 2026-11-30: loaded in the browser (not in legacy)

import { useSearchParams } from "next/navigation";
import { PageSkeleton, usePageData } from "@/components/browser-page";
import { Pagination } from "@/components/list-tools";
import {
  EmptyState,
  PageHero,
  Panel,
  Segmented,
  heroSecondary,
} from "@/components/kit";
import type { PageMeta } from "@/lib/admin-api";
import type { Lead } from "@/lib/cms-api";
import { LeadCard, StatusTabs } from "../leads";
import { ReloadContext, pickParams, useStatusCounts } from "../studio-browser";
import { plural } from "../studio-ui";

const STATUSES = ["new", "contacted", "scheduled", "closed"] as const;

/** Legacy `cms.leads.demos`: School / Student tabs, status filter, CSV export. */
export function DemosClient() {
  const params = pickParams(useSearchParams(), ["type", "status", "page"]);
  const status = params.get("status");
  const r = usePageData<{
    demos: Lead[];
    type: string;
    counts: { school: number; student: number };
  }>("/cms/demos", Object.fromEntries(params), "the requests");
  // The API answers `school` unless the type is `student`: the counts load in parallel with the list.
  const tabs = useStatusCounts("/cms/demos", STATUSES, {
    type: params.get("type") === "student" ? "student" : "school",
  });
  if (r.gate) return r.gate;
  if (!r.data || !tabs.counts) return <PageSkeleton />;
  const { demos, type, counts } = r.data;
  const meta = r.meta as unknown as PageMeta;
  const byStatus = tabs.counts;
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
          title="Demo Requests"
          subtitle="From the “Book a Demo” form"
          actions={
            <a
              href={`/app/website/demos/export?type=${type}`}
              className={heroSecondary}
            >
              ⬇ Export CSV
            </a>
          }
          stats={[
            {
              label: "School requests",
              value: counts.school.toLocaleString("en-IN"),
            },
            {
              label: "Student requests",
              value: counts.student.toLocaleString("en-IN"),
            },
            {
              label: `New (${type})`,
              value: byStatus.new ?? "—",
              hint: byStatus.new ? "not contacted yet" : "all followed up",
            },
            { label: `Scheduled (${type})`, value: byStatus.scheduled ?? "—" },
          ]}
        />
        <Panel
          title={`${type === "student" ? "Student" : "School"} requests`}
          subtitle={plural(meta.total, `${status ? `${status} ` : ""}request`)}
          action={
            <div className="flex flex-wrap gap-2">
              <Segmented
                label="Requester type"
                items={(["school", "student"] as const).map((t) => ({
                  key: t,
                  href: `/app/website/demos?type=${t}`,
                  on: type === t,
                  label: t === "school" ? "Schools" : "Students",
                  count: counts[t],
                }))}
              />
              <StatusTabs
                base="/app/website/demos"
                statuses={STATUSES}
                active={status}
                extra={`type=${type}`}
                counts={{
                  ...byStatus,
                  "": counts[type as "school" | "student"],
                }}
              />
            </div>
          }
          flush
        >
          {demos.length ? (
            <ul className="divide-y divide-line">
              {demos.map((d) => (
                <LeadCard
                  key={d.id}
                  kind="demos"
                  lead={d}
                  statuses={STATUSES}
                  lines={[
                    `${d.name}${d.organization ? ` · ${d.organization}` : ""}`,
                    `${d.email} · ${d.phone}`,
                    [
                      d.designation,
                      d.student_count && `${d.student_count} students`,
                      d.grade && `Class ${d.grade}`,
                      d.board,
                      d.city,
                    ]
                      .filter(Boolean)
                      .join(" · "),
                    d.message as string | null,
                  ]}
                />
              ))}
            </ul>
          ) : (
            <EmptyState
              icon="📅"
              title={`No ${type} demo requests${status ? ` marked ${status}` : ""}`}
              hint={
                status
                  ? "Try another tab."
                  : "Requests from the Book a Demo form show up here."
              }
            />
          )}
        </Panel>
        <Pagination
          base="/app/website/demos"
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
