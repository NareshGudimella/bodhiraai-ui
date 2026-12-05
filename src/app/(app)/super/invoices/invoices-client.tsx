"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { PageSkeleton, usePageData } from "@/components/browser-page";
import { Pagination, toParams } from "@/components/list-tools";
import {
  EmptyState,
  PageHero,
  Panel,
  StatusPill,
  heroSecondary,
  rowLinkClass,
} from "@/components/kit";
import { ProgressRing } from "@/components/charts/ProgressRing";
import { mjY, paise } from "@/lib/money";
import type { PageMeta } from "@/lib/admin-api";
import type { InvoiceSummary, PlatformInvoice } from "@/lib/super-api";
import {
  InstitutionAvatar,
  daysUntil,
} from "../institutions/institution-parts";
import { DeliveryBadges, ResendButton } from "../billing/invoice-delivery";
import { useStatusCounts } from "../billing/status-counts";
import {
  ListHead,
  StatusToolbar,
  cap,
  plural,
  relDays,
  statusTone,
} from "../billing/money-kit";

// 2026-11-30: loaded in the browser (not in legacy)
const BASE = "/app/invoices";
const STATUSES: [string, string][] = [
  ["paid", "Paid"],
  ["pending", "Pending"],
  ["failed", "Failed"],
  ["refunded", "Refunded"],
];
const COLS =
  "lg:grid-cols-[minmax(0,1.3fr)_minmax(0,2fr)_minmax(0,1.3fr)_minmax(0,1fr)_minmax(0,1.2fr)_minmax(0,1.5fr)]";

/** shortcut: figures from the rows shown, for an API without `meta.summary` (exact on one unfiltered page); drop once every API has it. */
function fromRows(rows: PlatformInvoice[]): InvoiceSummary {
  const by_status: InvoiceSummary["by_status"] = {};
  for (const r of rows) {
    const b = (by_status[r.status] ??= { count: 0, total_paise: 0 });
    b.count++;
    b.total_paise += r.total_paise;
  }
  return { by_status };
}

/** Paid date, or how long a pending invoice has waited (amber after 3 days). */
function Settled({ r }: { r: PlatformInvoice }) {
  if (r.status === "paid" && r.paid_at)
    return (
      <span className="text-[11px] text-ink-3">Paid {mjY(r.paid_at)}</span>
    );
  if (r.status === "pending" && r.issued_at) {
    const n = -daysUntil(r.issued_at);
    return (
      <span
        className={`text-[11px] font-medium ${n > 3 ? "text-warning" : "text-ink-3"}`}
      >
        {n <= 0 ? "Issued today" : `Waiting ${plural(n, "day")}`}
      </span>
    );
  }
  return null;
}

/** not in legacy: invoices of individual students and (2026-12-05) of institutions, with their email / WhatsApp delivery and Resend. */
export function InvoicesClient() {
  const sp = useSearchParams();
  const params = toParams(Object.fromEntries(sp), ["status", "q", "page"]);
  const status = params.get("status") ?? "";
  const q = params.get("q") ?? "";
  const {
    data: rows,
    meta: rawMeta,
    gate,
    reload,
  } = usePageData<PlatformInvoice[]>(
    "/super/invoices",
    Object.fromEntries(params),
    "invoices",
  );
  const meta = rawMeta as unknown as
    (PageMeta & { summary?: InvoiceSummary }) | null;
  // Tab counts: the summary's, else the API's own total per status for the same search.
  const fetched = useStatusCounts(
    "/super/invoices",
    STATUSES.map(([s]) => s),
    q,
    !!rows && !meta?.summary,
  );
  if (gate || !rows || !meta) return gate;
  const sum = meta.summary ?? fromRows(rows);
  const counts: Record<string, number> | null = meta.summary
    ? Object.fromEntries(
        Object.entries(sum.by_status).map(([k, v]) => [k, v.count]),
      )
    : fetched;
  if (!counts) return <PageSkeleton />;
  const c = (s: string) => counts[s] ?? 0;
  const money = (s: string) => sum.by_status[s]?.total_paise ?? 0;
  const all =
    !meta.summary && !status
      ? meta.total
      : Object.values(counts).reduce((a, b) => a + b, 0);
  // Exact unless an older API sent no summary and the rows are one page of several (or one status).
  const exact = !!meta.summary || (meta.last_page <= 1 && !status);
  const scope = exact ? "" : " · this page";
  const billed = Object.values(sum.by_status).reduce(
    (n, b) => n + b.total_paise,
    0,
  );
  const due = money("paid") + money("pending") + money("failed");
  const rate = due ? (money("paid") / due) * 100 : null;
  // An older API with a status filter: the rows hold one status, so ₹ figures would mislead.
  const inr = (n: number) => (!meta.summary && status ? "—" : paise(n, 0));
  const label = STATUSES.find(([s]) => s === status)?.[1].toLowerCase();

  return (
    <div className="space-y-6">
      <PageHero
        eyebrow="Billing · Invoices"
        icon="🧾"
        title="Invoices"
        subtitle="Invoices issued after each successful payment, to individual students and institutions, with what was collected, what is outstanding and whether the invoice reached them by email and WhatsApp."
        chips={q ? [{ label: `Search: “${q}”`, tone: "outline" }] : undefined}
        actions={
          <>
            <Link href="/app/subscriptions" className={heroSecondary}>
              Subscriptions
            </Link>
            <Link href="/app/revenue" className={heroSecondary}>
              Revenue
            </Link>
          </>
        }
        stats={[
          {
            label: "Invoices",
            value: all.toLocaleString("en-IN"),
            hint: `${inr(billed)} invoiced${scope}`,
          },
          {
            label: `Collected${scope}`,
            value: inr(money("paid")),
            hint: c("paid")
              ? plural(c("paid"), "paid invoice")
              : "nothing collected yet",
          },
          {
            label: `Outstanding${scope}`,
            value: (
              <span className={money("pending") ? "text-warning" : undefined}>
                {inr(money("pending"))}
              </span>
            ),
            hint: c("pending")
              ? `${plural(c("pending"), "invoice")} awaiting payment`
              : "none outstanding",
          },
          {
            label: `Failed${scope}`,
            value: (
              <span className={money("failed") ? "text-danger" : undefined}>
                {inr(money("failed"))}
              </span>
            ),
            hint: c("failed")
              ? plural(c("failed"), "failed payment")
              : "no failed payments",
          },
          {
            label: `Refunded${scope}`,
            value: inr(money("refunded")),
            hint: c("refunded")
              ? plural(c("refunded"), "refund")
              : "no refunds",
          },
        ]}
        aside={
          <ProgressRing
            value={rate}
            label="Collection rate"
            size={76}
            color="var(--success)"
          />
        }
      />

      <StatusToolbar
        base={BASE}
        statuses={STATUSES}
        status={status}
        q={q}
        counts={counts}
        all={all}
        placeholder="Number, student name or email"
        shown={
          <>
            <b className="font-semibold tabular-nums text-ink">
              {meta.total.toLocaleString("en-IN")}
            </b>{" "}
            {label ? `${label} ` : ""}
            {meta.total === 1 ? "invoice" : "invoices"}
            {status && exact ? ` · ${paise(money(status))}` : ""}
            {meta.last_page > 1
              ? ` · page ${meta.current_page} of ${meta.last_page}`
              : ""}
          </>
        }
      />

      <Panel flush>
        {rows.length ? (
          <>
            <ListHead
              cols={COLS}
              labels={[
                ["Invoice"],
                ["Billed to"],
                ["Plan"],
                ["Total", "text-right"],
                ["Status"],
                ["Delivery"],
              ]}
            />
            <ul className="divide-y divide-line">
              {rows.map((r) => (
                <li
                  key={r.id}
                  className={`group relative grid grid-cols-2 items-center gap-x-6 gap-y-3 px-5 py-4 transition hover:bg-primary-light/40 lg:grid ${COLS}`}
                >
                  <div className="min-w-0">
                    <p className="truncate font-mono text-[13px] font-medium text-ink">
                      {r.number}
                    </p>
                    <p className="text-[11px] text-ink-3">
                      Issued {mjY(r.issued_at)}
                      {r.issued_at && (
                        <span className="hidden sm:inline">
                          {" "}
                          · {relDays(daysUntil(r.issued_at))}
                        </span>
                      )}
                    </p>
                  </div>
                  <p className="pr-6 text-right text-base font-semibold tabular-nums text-ink lg:hidden">
                    {paise(r.total_paise)}
                  </p>
                  <div className="col-span-2 flex min-w-0 items-center gap-3 lg:col-span-1">
                    <InstitutionAvatar
                      name={r.student?.name ?? r.school?.name ?? "?"}
                      size="sm"
                    />
                    <div className="min-w-0">
                      {r.student ? (
                        <Link
                          href={`/app/individual-students/${r.student.id}?name=${encodeURIComponent(r.student.name)}`}
                          className={`${rowLinkClass} block truncate text-sm`}
                        >
                          {r.student.name}
                        </Link>
                      ) : r.school ? (
                        <Link
                          href={`/app/institutions/${r.school.id}`}
                          className={`${rowLinkClass} block truncate text-sm`}
                        >
                          {r.school.name}
                        </Link>
                      ) : null}
                      <p className="truncate text-xs text-ink-2">
                        {r.student ? (
                          (r.student.email ?? (
                            <span className="text-ink-3">No email</span>
                          ))
                        ) : (
                          <span className="text-ink-3">
                            Institution{r.manual ? " · manual grant" : ""}
                          </span>
                        )}
                      </p>
                    </div>
                  </div>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-ink">
                      {r.plan_name ?? "—"}
                    </p>
                    {r.cycle && (
                      <p className="text-[11px] text-ink-3">
                        Billed {r.cycle.toLowerCase()}
                      </p>
                    )}
                  </div>
                  {/* differs from the earlier page: paise() already adds ₹, the old cell printed "₹₹" */}
                  <p className="hidden text-right text-sm font-semibold tabular-nums text-ink lg:block">
                    {paise(r.total_paise)}
                  </p>
                  <div className="flex min-w-0 flex-col items-start gap-1">
                    <StatusPill tone={statusTone(r.status)}>
                      {cap(r.status)}
                    </StatusPill>
                    <Settled r={r} />
                  </div>
                  <div className="relative z-10 col-span-2 flex min-w-0 flex-wrap items-start gap-2 lg:col-span-1">
                    {r.status === "paid" ? (
                      <>
                        <DeliveryBadges d={r.delivery} />
                        <ResendButton
                          path={`/super/invoices/${r.id}/resend`}
                          onDone={() => void reload()}
                        />
                      </>
                    ) : (
                      <span className="text-xs text-ink-3">—</span>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          </>
        ) : q || status ? (
          <EmptyState
            icon="🔍"
            title={`No ${label ? `${label} ` : ""}invoices${q ? ` match “${q}”` : ""}`}
            hint="Try another status or search."
            action={
              <Link
                href={BASE}
                className="text-sm font-medium text-brand hover:underline"
              >
                Show all invoices
              </Link>
            }
          />
        ) : (
          <EmptyState
            icon="🧾"
            title="No invoices yet"
            hint="An invoice is issued each time an individual student pays for a plan at checkout."
            action={
              <Link href="/app/subscriptions" className={heroSecondary}>
                Subscriptions
              </Link>
            }
          />
        )}
      </Panel>
      {meta.last_page > 1 && (
        <Pagination
          base={BASE}
          params={params}
          page={meta.current_page}
          lastPage={meta.last_page}
          perPage={meta.per_page}
          total={meta.total}
        />
      )}
    </div>
  );
}
