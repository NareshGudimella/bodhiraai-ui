"use client";

import { notFound, useParams } from "next/navigation";
import { Trail, heroPrimary } from "@/components/kit";
import { PageSkeleton, usePageData } from "@/components/browser-page";
import type { billingApi } from "@/lib/billing-api";
import { mjY, paise } from "@/lib/money";
import { useBrowserData } from "@/lib/use-browser-data";
import { PrintButton } from "./print-button";

type Billing = Awaited<ReturnType<typeof billingApi.school>>;
type Pricing = Awaited<ReturnType<typeof billingApi.pricing>>;

const ucfirst = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/**
 * not in legacy (2026-11-29): a printable receipt for one of the institution's payments.
 * Read from the billing page's own list (the API's latest 20 payments), so no new endpoint.
 */
export function ReceiptClient() {
  const { id = "" } = useParams<{ id: string }>();
  const { data: billing, gate } = usePageData<Billing>(
    "/admin/billing",
    {},
    "the receipt",
  );
  const { data: catalogue, loading } = useBrowserData<Pricing>("/pricing"); // names only: an error just falls back to the key
  if (gate) return gate;
  if (!billing || loading) return <PageSkeleton label="Loading receipt" />;
  const { school, payments } = billing;
  const p = payments.find((x) => String(x.id) === id && x.status === "paid");
  if (!p || !school) notFound();
  const number = `#INV-${String(p.id).padStart(6, "0")}`;
  const planName =
    catalogue?.school.find((x) => x.key === `school_${p.plan}`)?.name ??
    `${ucfirst(p.plan)} plan`;
  const place = [school.address, school.city, school.state, school.country]
    .filter(Boolean)
    .join(", ");
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 print:hidden">
        <Trail
          items={[
            { href: "/app/billing", label: "Plan & billing" },
            { label: `Receipt ${number}` },
          ]}
        />
        <PrintButton className={heroPrimary} />
      </div>
      <article className="print-area mx-auto max-w-2xl rounded-2xl bg-card p-8 shadow-card ring-1 ring-line print:max-w-none print:p-0 print:shadow-none print:ring-0">
        <header className="flex flex-wrap items-start justify-between gap-4 border-b border-line pb-6">
          <div>
            <p className="text-lg font-bold tracking-tight text-ink">
              Bodhira.ai
            </p>
            <p className="text-xs text-ink-3">Payment receipt</p>
          </div>
          <div className="text-right">
            <p className="font-mono text-sm font-semibold text-ink">{number}</p>
            <p className="text-xs text-ink-3">Paid {mjY(p.created_at)}</p>
          </div>
        </header>
        <section className="grid gap-6 py-6 sm:grid-cols-2">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wide text-ink-3">
              Billed to
            </p>
            <p className="mt-1 font-medium text-ink">{school.name}</p>
            <p className="text-sm text-ink-2">
              {[school.code, school.email, school.phone]
                .filter(Boolean)
                .join(" · ")}
            </p>
            {place && <p className="text-sm text-ink-2">{place}</p>}
          </div>
          <div className="sm:text-right">
            <p className="text-[11px] font-semibold uppercase tracking-wide text-ink-3">
              Payment
            </p>
            <p className="mt-1 text-sm text-ink-2">
              {ucfirst(p.gateway)} · {p.currency.toUpperCase()}
            </p>
            <p className="text-sm text-ink-2">
              Status: <span className="font-medium text-success">Paid</span>
            </p>
          </div>
        </section>
        <table className="w-full text-sm">
          <thead>
            <tr className="border-y border-line text-left text-[11px] uppercase tracking-wide text-ink-3">
              <th className="py-2 font-semibold">Description</th>
              <th className="py-2 text-right font-semibold">Amount</th>
            </tr>
          </thead>
          <tbody>
            <tr className="border-b border-line">
              <td className="py-3 text-ink">
                {planName} subscription
                {p.period_start && p.period_end && (
                  <span className="block text-xs text-ink-3">
                    {mjY(p.period_start)} – {mjY(p.period_end)}
                  </span>
                )}
              </td>
              <td className="py-3 text-right tabular-nums text-ink">
                {paise(p.amount_paise)}
              </td>
            </tr>
          </tbody>
          <tfoot>
            <tr>
              <td className="pt-4 text-right font-semibold text-ink">
                Total paid
              </td>
              <td className="pt-4 text-right text-lg font-semibold tabular-nums text-ink">
                {paise(p.amount_paise)}
              </td>
            </tr>
          </tfoot>
        </table>
        <p className="mt-8 text-xs text-ink-3">
          This receipt confirms a payment received by Bodhira.ai. It is not a
          tax invoice.
        </p>
      </article>
    </div>
  );
}
