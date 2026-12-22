"use client";

import Link from "next/link";
import { forgetBranding } from "@/lib/branding";
import { usePathname } from "next/navigation";
import { useEffect, useRef, type ReactNode } from "react";
import { logout } from "@/lib/auth-actions";
import type { User } from "@/lib/dal";
import { buttonClass, secondaryButtonClass } from "./ui";

/** Billing for the admin; the popup instead of any other page. Rendered only for a loaded, unpaid user (the path isn't known while prerendering). */
export function PaymentGate({ user, onCheck, children }: { user: User; onCheck: () => void; children: ReactNode }) {
  const path = usePathname();
  return user.role === "admin" && path.startsWith("/app/billing") ? children : <PaymentLock user={user} onCheck={onCheck} />;
}

/**
 * not in legacy (2026-12-19): shown over every page but Billing while the institution's plan is not
 * paid. It can't be dismissed, and the API refuses everything else too (403 `payment_required`).
 */
function PaymentLock({ user, onCheck }: { user: User; onCheck: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current;
    if (d && !d.open) d.showModal();
  }, []);
  const admin = user.role === "admin";
  return (
    <dialog
      ref={ref}
      onCancel={(e) => e.preventDefault()}
      aria-labelledby="payment-lock"
      className="m-auto w-[min(28rem,calc(100vw-2rem))] rounded-2xl bg-card p-7 text-center text-ink shadow-2xl ring-1 ring-line backdrop:bg-ink/50 backdrop:backdrop-blur-sm"
    >
      <h2 id="payment-lock" className="text-xl font-semibold tracking-tight">
        Plan not paid yet
      </h2>
      <p className="mt-2 text-sm leading-relaxed text-ink-2">
        {admin
          ? `Pay the plan for ${user.school?.name ?? "your institution"} to open your dashboard. Teachers, students and parents get access after the payment too.`
          : `${user.school?.name ?? "Your institution"} hasn't paid for its plan yet. Please contact your institution.`}
      </p>
      <div className="mt-6 flex flex-col gap-2">
        {admin && (
          <Link href="/app/billing" className={`${buttonClass} text-center`}>
            Pay the plan
          </Link>
        )}
        <button type="button" onClick={onCheck} className={secondaryButtonClass}>
          Already paid? Check again
        </button>
        <form action={logout} onSubmit={forgetBranding}>
          <button className="mt-1 text-sm text-ink-3 hover:text-ink hover:underline">Sign out</button>
        </form>
      </div>
    </dialog>
  );
}
