import type { Metadata } from "next";
import Link from "next/link";
import { EmptyState, PageHero, Panel, Segmented } from "@/components/kit";
import { Pagination, toParams } from "@/components/list-tools";
import { ENQUIRY_STATUSES, superApi } from "@/lib/super-api";
import { EnquiryStatus } from "./enquiry-status";
import { Initials, cap } from "../institutions/list-parts";
import { requireRole } from "@/lib/dal";
import { LEADS } from "@/lib/roles";

export const metadata: Metadata = { title: "Student enquiries" };

const HINT: Record<(typeof ENQUIRY_STATUSES)[number], string> = {
  new: "waiting for a first call",
  contacted: "in conversation",
  enrolled: "became students",
  closed: "no further action",
};

export default async function EnquiriesPage({ searchParams }: PageProps<"/super/enquiries">) {
  await requireRole(...LEADS);
  const params = toParams(await searchParams, ["status", "page"]);
  const { enquiries, counts, status, meta } = await superApi.enquiries(params);
  const total = Object.values(counts).reduce((a, b) => a + b, 0);
  const pct = (n: number) => (total ? `${Math.round((n / total) * 100)}% of all` : "none yet");
  return (
    <div className="space-y-6">
      <PageHero
        eyebrow="Leads"
        title="Student enquiries"
        subtitle="Interested students from the public enquiry form. Change a status as you follow up."
        stats={[
          { label: "Enquiries", value: total.toLocaleString("en-IN"), hint: "from the website" },
          ...ENQUIRY_STATUSES.map((s) => ({ label: cap(s), value: (counts[s] ?? 0).toLocaleString("en-IN"), hint: s === "enrolled" ? pct(counts[s] ?? 0) : HINT[s] })),
        ]}
      />
      <div className="flex">
        <Segmented
          label="Filter by status"
          items={[
            { key: "all", href: "/app/enquiries", on: !status, label: "All", count: total },
            ...ENQUIRY_STATUSES.map((s) => ({ key: s, href: `/app/enquiries?status=${s}`, on: status === s, label: cap(s), count: counts[s] ?? 0 })),
          ]}
        />
      </div>
      <Panel flush title={status ? `${cap(status)} enquiries` : "All enquiries"} subtitle={meta.last_page > 1 ? `Page ${meta.current_page} of ${meta.last_page}` : "Newest first."}>
        {enquiries.length ? (
          <ul className="divide-y divide-line">
            {enquiries.map((q) => {
              const about = [q.grade && `Grade ${q.grade}`, q.board, q.city, q.school_name].filter(Boolean);
              return (
                <li key={q.id} className="flex flex-wrap items-start gap-4 px-5 py-4 sm:flex-nowrap">
                  <Initials name={q.name} />
                  <div className="min-w-0 flex-1 basis-56 space-y-1">
                    <p className="flex flex-wrap items-baseline gap-x-2">
                      <span className="font-medium text-ink">{q.name}</span>
                      {q.created_at && <span className="text-xs text-ink-3">{new Date(q.created_at).toLocaleDateString("en-IN")}</span>}
                    </p>
                    <p className="break-all text-xs text-ink-2">{q.email} · {q.phone}</p>
                    {about.length > 0 && (
                      <p className="flex flex-wrap gap-1.5 pt-0.5">
                        {about.map((a, i) => <span key={i} className="rounded-md bg-page px-1.5 py-0.5 text-[11px] font-medium text-ink-2 ring-1 ring-inset ring-line">{a}</span>)}
                      </p>
                    )}
                    {q.message && <p className="mt-2 whitespace-pre-line rounded-lg bg-page px-3 py-2 text-sm text-ink-2 ring-1 ring-inset ring-line">{q.message}</p>}
                  </div>
                  <EnquiryStatus id={q.id} status={q.status} />
                </li>
              );
            })}
          </ul>
        ) : (
          <EmptyState
            icon="📮"
            title={status ? `No enquiries marked ${status}` : "No enquiries yet"}
            hint={status ? "Try another status." : "They arrive from the public enquiry form."}
            action={status && <Link href="/app/enquiries" className="text-sm font-medium text-brand hover:underline">Show all enquiries</Link>}
          />
        )}
      </Panel>
      {meta.last_page > 1 && <Pagination base="/app/enquiries" params={params} page={meta.current_page} lastPage={meta.last_page} perPage={meta.per_page} total={meta.total} />}
    </div>
  );
}
