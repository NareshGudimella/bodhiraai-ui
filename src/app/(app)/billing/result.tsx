import Link from "next/link";
import { Suspense } from "react";
import { heroPrimary } from "@/components/kit";
import { getCurrentUser } from "@/lib/dal";

/** Legacy `billing.result`: where a gateway sends the school admin back after checkout. */
export function BillingResult({ status }: { status: "success" | "cancelled" }) {
  const ok = status === "success";
  return (
    <main className="flex flex-1 items-center justify-center bg-page px-4 py-12">
      <div className="w-full max-w-lg rounded-2xl bg-card p-8 text-center shadow-card ring-1 ring-line">
        <span aria-hidden className={`mx-auto mb-5 grid size-16 place-items-center rounded-full text-3xl ring-8 ${ok ? "bg-success text-white ring-success/15" : "bg-primary-light text-ink-2 ring-line/60"}`}>{ok ? "✓" : "⏸"}</span>
        <h1 className="text-2xl font-semibold tracking-tight text-ink">
          {ok ? "Payment Successful" : "Checkout Cancelled"}
        </h1>
        <p className="mt-2 text-sm text-ink-2">
          {ok ? "Payment received — your plan will activate once verified." : "Checkout cancelled. No charge was made."}
        </p>
        <Suspense>
          <SignedIn />
        </Suspense>
        <Link href="/app/billing" className={`${heroPrimary} mt-6 inline-block`}>
          Back to Billing
        </Link>
      </div>
    </main>
  );
}

/** Legacy `auth` middleware: signed-out visitors go to /login. */
async function SignedIn() {
  await getCurrentUser();
  return null;
}
