"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { PageHero, StatusPill } from "@/components/kit";
import { PageSkeleton, usePageData } from "@/components/browser-page";
import { setSignupMode } from "@/lib/super-actions";
import type { SignupModeView } from "@/lib/super-api";

/** not in legacy (2026-12-03): the sign-up switch (free trial or direct payment), loaded and saved in the browser. */
export function PmsClient() {
  const { data, gate } = usePageData<SignupModeView>("/super/signup-mode", {}, "the sign-up mode");
  if (gate || !data) return gate ?? <PageSkeleton />;
  return (
    <div className="space-y-8">
      <PageHero
        eyebrow="Platform"
        icon="🎛️"
        title="PMS · Panel Management"
        subtitle="How a student who signs up from the pricing page starts."
      />
      <SignupCard initial={data} />
    </div>
  );
}

const PAYMENTS_NOTE: Record<SignupModeView["payments"], string> = {
  live: "Razorpay is connected: students pay at checkout.",
  demo: "No payment keys: checkout runs in demo mode (no money is taken). Connect Razorpay before going live.",
  unavailable: "Connect Razorpay under Integrations to turn on direct payment.",
};

/** The trial / direct-payment switch. */
function SignupCard({ initial }: { initial: SignupModeView }) {
  const [view, setView] = useState(initial);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [pending, start] = useTransition();
  const choose = (mode: SignupModeView["mode"]) => {
    if (mode === view.mode || pending) return;
    setMsg(null);
    start(async () => {
      const r = await setSignupMode(mode);
      if (r.ok) setView(r.view);
      setMsg({ ok: r.ok, text: r.message });
    });
  };
  const directBlocked = view.payments === "unavailable";
  const fallback = view.mode === "direct" && view.effective_mode === "trial";

  return (
    <div className="rounded-2xl bg-card p-5 shadow-card ring-1 ring-line">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0 max-w-xl">
          <p className="text-sm font-semibold text-ink">New student sign-up</p>
          <p className="mt-1 text-xs text-ink-3">
            <strong className="text-ink-2">Free trial:</strong> students start with the plan&apos;s free trial and pay later.{" "}
            <strong className="text-ink-2">Direct payment:</strong> no trial; sign-up goes straight to checkout and access starts once paid. Existing students
            and their trials are not changed.
          </p>
        </div>
        <div role="radiogroup" aria-label="Sign-up mode" className="inline-flex rounded-xl bg-page p-1 ring-1 ring-line">
          {(
            [
              ["trial", "Free trial"],
              ["direct", "Direct payment"],
            ] as const
          ).map(([mode, label]) => {
            const on = view.mode === mode;
            const disabled = pending || (mode === "direct" && directBlocked && !on);
            return (
              <button
                key={mode}
                type="button"
                role="radio"
                aria-checked={on}
                disabled={disabled}
                onClick={() => choose(mode)}
                className={`rounded-lg px-4 py-2 text-sm font-semibold transition ${
                  on ? "bg-brand text-white shadow-sm" : "text-ink-2 hover:bg-card"
                } disabled:cursor-not-allowed disabled:opacity-50`}
              >
                {label}
              </button>
            );
          })}
        </div>
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-2 text-xs">
        <StatusPill tone={view.payments === "live" ? "success" : view.payments === "demo" ? "warning" : "danger"}>
          {view.payments === "live" ? "Payments live" : view.payments === "demo" ? "Demo checkout" : "No payment gateway"}
        </StatusPill>
        <span className="text-ink-3">{PAYMENTS_NOTE[view.payments]}</span>
        {view.payments !== "live" && (
          <Link href="/app/system/integrations#int-payments" className="font-semibold text-brand hover:underline">
            Set up payments →
          </Link>
        )}
      </div>
      {fallback && (
        <p role="status" className="mt-3 rounded-lg bg-warning/10 px-3 py-2 text-xs text-ink-2 ring-1 ring-warning/20">
          Direct payment is saved, but new students get the free trial until a payment gateway is connected.
        </p>
      )}
      {msg && (
        <p role={msg.ok ? "status" : "alert"} className={`mt-3 text-xs font-medium ${msg.ok ? "text-success" : "text-danger"}`}>
          {pending ? "Saving…" : msg.text}
        </p>
      )}
    </div>
  );
}
