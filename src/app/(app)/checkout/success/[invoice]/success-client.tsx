"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useEffect } from "react";
import {
  DetailList,
  StatusPill,
  heroPrimary,
  heroSecondary,
} from "@/components/kit";
import { usePageData } from "@/components/browser-page";
import type { Invoice } from "@/lib/billing-api";
import { paise } from "@/lib/money";

/** 2026-11-30: loaded in the browser (not in legacy). Legacy CheckoutController::success (`billing.thank-you`). */
export function CheckoutSuccessClient() {
  const { invoice: param } = useParams<{ invoice: string }>();
  const router = useRouter();
  const { data: invoice, gate } = usePageData<Invoice>(
    `/billing/invoices/${encodeURIComponent(param)}`,
    {},
    "this invoice",
  );
  const publicId = invoice?.public_id;
  // Old numeric links go to the public id URL (lib/canonical.ts did this on the server).
  useEffect(() => {
    if (publicId && /^\d+$/.test(param))
      router.replace(`/app/checkout/success/${encodeURIComponent(publicId)}`);
  }, [publicId, param, router]);
  if (gate || !invoice) return gate;
  return (
    <section className="relative mx-auto mt-4 max-w-2xl overflow-hidden rounded-2xl bg-card shadow-card ring-1 ring-line">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 top-0 h-40"
        style={{
          background:
            "linear-gradient(180deg, color-mix(in srgb, var(--success) 14%, transparent), transparent)",
        }}
      />
      <div className="relative p-8 text-center">
        <span
          aria-hidden
          className="mx-auto grid size-16 place-items-center rounded-full bg-success text-3xl text-white shadow-card ring-8 ring-success/15"
        >
          ✓
        </span>
        <h1 className="mt-5 text-3xl font-semibold tracking-tight text-ink">
          Payment successful
        </h1>
        <p className="mt-2 text-ink-2">
          Your <b className="text-ink">{invoice.plan_name}</b> subscription is
          now active.
        </p>
      </div>
      <div className="relative mx-6 mb-6 rounded-xl bg-page px-5 py-4 text-left ring-1 ring-inset ring-line sm:mx-8">
        <DetailList
          items={[
            [
              "Invoice number",
              <span key="n" className="font-mono font-semibold">
                {invoice.number}
              </span>,
            ],
            [
              "Amount",
              <span key="a" className="font-semibold tabular-nums">
                {paise(invoice.total_paise)}
              </span>,
            ],
            [
              "Email",
              <span key="e" className="break-all">
                {invoice.billing_email}
              </span>,
            ],
            [
              "Status",
              invoice.email_sent_at ? (
                <StatusPill key="s" tone="success">
                  Invoice emailed
                </StatusPill>
              ) : (
                <StatusPill key="s" tone="neutral">
                  Saved to your account
                </StatusPill>
              ),
            ],
          ]}
        />
      </div>
      <div className="relative flex flex-wrap justify-center gap-2 px-8">
        <Link href="/app/dashboard" className={heroPrimary}>
          Go to dashboard →
        </Link>
        {invoice.pdf_path && (
          <a
            href={`/invoices/${invoice.public_id ?? invoice.id}/download`}
            className={heroSecondary}
          >
            ⬇ Download invoice
          </a>
        )}
      </div>
      <p className="relative mt-6 border-t border-line px-8 py-4 text-center text-xs text-ink-3">
        Trouble with your invoice? Reach out at{" "}
        <b className="text-ink-2">hello@bodhira.com</b>.
      </p>
    </section>
  );
}
