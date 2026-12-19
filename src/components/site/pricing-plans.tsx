"use client";

import { useState } from "react";
import type { PricePlan } from "@/lib/site-api";
import { Icon } from "./icons";
import { BTN_FOCUS, BTN_FOCUS_DARK, FOCUS_BUTTON, badge } from "./kit-content-ui";
import { CheckList } from "./page-kit";
import { btn, cx, eyebrowClass } from "./ui";
import { LIMIT_ROWS, limitLines } from "@/lib/plan-limits";
import { featureMatrix, maxYearlySavingPct, yearlySavingPct } from "@/lib/plan-savings";

type Cycle = "monthly" | "yearly";

const INR = new Intl.NumberFormat("en-IN");

const STUDENT_TAGLINE = "Full access to Bodhira.ai's courses, tests and AI doubt solver.";
const STUDENT_FEATURES = ["Unlimited access to all courses", "AI doubt solver", "Practice tests"];
const SCHOOL_TAGLINE = "For schools that want every student on Bodhira.ai with admin tooling.";
const SCHOOL_FEATURES = ["Unlimited teacher + student seats", "Class & syllabus management", "Assignments & tests", "Analytics dashboard"];

/** Muted text on a plan card: maroon-tinted cream on the featured (dark) card. */
const muted = (dark: boolean) => (dark ? "text-[rgba(255,244,230,.72)]" : "text-muted");

function PlanCard({ plan, cycle, audience }: { plan: PricePlan; cycle: Cycle; audience: "student" | "school" }) {
  const student = audience === "student";
  const dark = !!plan.is_featured;
  // not in legacy (2026-12-19): a school plan's teacher, student and branch limits come first.
  const limits = student ? [] : limitLines(plan);
  const own = plan.features?.length ? plan.features : student ? STUDENT_FEATURES : SCHOOL_FEATURES.slice(limits.length ? 1 : 0);
  const features = [...limits, ...own];
  const amount = cycle === "yearly" ? plan.yearly_price : plan.monthly_price;
  const saving = cycle === "yearly" ? yearlySavingPct(plan) : 0;
  return (
    <article
      className={cx(
        "relative flex h-full flex-col rounded-lg border px-8 pt-9 pb-8 max-xl:px-6 max-xl:pt-8 max-xl:pb-7",
        "[transition:transform_.3s_var(--ease-bh),box-shadow_.3s_var(--ease-bh),border-color_.3s]",
        // Hover as the legacy cascade drew it: the theme's `article:hover` shadow, no lift (see the doc comment below).
        "hover:border-[rgba(196,149,96,.45)] hover:shadow-[0_26px_50px_-26px_rgba(42,14,19,.45)]",
        dark
          ? "border-[rgba(226,184,115,.55)] bg-[radial-gradient(80%_60%_at_100%_0%,rgba(226,184,115,.22),transparent_60%),linear-gradient(165deg,#3A1620_0%,#2A0E13_100%)] text-[rgba(255,244,230,.82)] shadow-[0_40px_80px_-40px_rgba(42,14,19,.75)] lg:motion-safe:[transform:translateY(-12px)]"
          : "border-line bg-white shadow-sm",
      )}
    >
      {plan.is_featured && (
        <span className={badge("gold", undefined, "absolute top-5 right-5")}>
          <Icon name="star" size={12} className="fill-current" /> Most popular
        </span>
      )}
      <h3 className={cx("m-0 mb-1.5 pr-[110px] font-sans text-[21px] leading-[1.2] font-extrabold tracking-[-.02em] transition-none", dark ? "text-white" : "text-ink")}>{plan.name}</h3>
      <p className={cx("mt-0 mb-6 min-h-11 font-sans text-[14.5px] leading-[1.5] font-normal", muted(dark))}>{plan.tagline ?? (student ? STUDENT_TAGLINE : SCHOOL_TAGLINE)}</p>
      <p className={cx("mt-0 mb-1 flex items-baseline gap-1 font-sans text-base leading-[1.65] font-normal tabular-nums", dark ? "text-white" : "text-ink")} aria-live="polite">
        <span className="mt-1.5 self-start text-[24px] font-bold">₹</span>
        <span className="text-[length:clamp(40px,2vw_+_24px,50px)] leading-none font-extrabold tracking-[-.04em]">{INR.format(amount)}</span>
        <span className={cx("text-[15px] font-semibold", muted(dark))}>/{cycle === "yearly" ? "year" : "month"}</span>
      </p>
      <p className={cx("mt-1 mb-0 min-h-[22px] font-sans text-[13.5px] leading-[1.5] tabular-nums", muted(dark))}>
        {cycle === "yearly"
          ? plan.yearly_price > 0 && <>₹{INR.format(Math.round(plan.yearly_price / 12))}/month, billed ₹{INR.format(plan.yearly_price)} once a year</>
          : plan.yearly_price > 0 && <>or ₹{INR.format(plan.yearly_price)}/year{yearlySavingPct(plan) > 0 && <> (save {yearlySavingPct(plan)}%)</>}</>}
        {student && amount > 0 && <><br />About ₹{INR.format(Math.ceil(amount / (cycle === "yearly" ? 365 : 30)))} a day</>}
      </p>
      <div className="mt-3 flex min-h-[30px] flex-wrap gap-2">
        {saving > 0 && <span className={badge(dark ? "successDark" : "success")}>Save {saving}% vs monthly</span>}
        {student && plan.trial_days > 0 && (
          <span className={badge(dark ? "successDark" : "success")}><Icon name="sparkles" size={13} /> {plan.trial_days}-day free trial, no card needed</span>
        )}
      </div>
      {plan.description && <p className={cx("mt-5 mb-0 font-sans text-[14.5px] leading-[1.6]", dark ? "text-[rgba(255,244,230,.9)]" : "text-body")}>{plan.description}</p>}
      <hr className={cx("my-6 h-px border-0 opacity-25", dark ? "bg-[rgba(255,255,255,.14)]" : "bg-line-2")} />
      <p className={cx("mt-0 mb-4 font-sans text-[12px] leading-[1.65] font-extrabold tracking-[.1em] uppercase", muted(dark))}>What&rsquo;s included</p>
      <CheckList items={features} className="mb-8 flex-1 content-start" dark={dark} />
      {student ? (
        <a
          href={`/register/student?plan=${encodeURIComponent(plan.key)}&cycle=${cycle}`}
          className={btn(dark ? "gold" : "maroon", "lg", cx("w-full", dark ? BTN_FOCUS_DARK : BTN_FOCUS))}
          data-key={plan.key}
        >
          {plan.trial_days > 0 ? `Start ${plan.trial_days}-day free trial` : amount > 0 ? "Subscribe now" : "Get Started"} <Icon name="arrowRight" size={18} />
        </a>
      ) : (
        <a href="/contact" className={btn(dark ? "gold" : "ghost", "lg", cx("w-full", dark ? BTN_FOCUS_DARK : BTN_FOCUS))}>
          Talk to Sales <Icon name="arrowRight" size={18} />
        </a>
      )}
      <p className={cx("mt-3 mb-0 text-center font-sans text-[12.5px] leading-[1.5]", muted(dark))}>
        {student ? "Cancel anytime · Secure checkout · GST invoice" : "Every class, teacher and parent · GST invoice"}
      </p>
    </article>
  );
}

/** Plan grid columns: 3 / 2 / 1 plans (was `bp-plans` + `--2` / `--1`); 2 columns under 992px, 1 under 768px. */
const PLANS: Record<number, string> = {
  3: "grid-cols-3",
  2: "mx-auto max-w-[880px] grid-cols-2",
  1: "mx-auto max-w-[460px] grid-cols-1",
};
/** An odd last card on the two-column (tablet) grid is centred at half width (full width again on phones). */
const ODD_LAST = cx(
  "max-lg:[&>:last-child:nth-child(odd):not(:first-child)]:col-span-full max-lg:[&>:last-child:nth-child(odd):not(:first-child)]:w-full",
  "max-lg:[&>:last-child:nth-child(odd):not(:first-child)]:max-w-[calc(50%-12px)] max-lg:[&>:last-child:nth-child(odd):not(:first-child)]:justify-self-center",
  "max-md:[&>:last-child:nth-child(odd):not(:first-child)]:max-w-none",
);

function Group({ id, title, sub, plans, cycle, audience }: { id: string; title: string; sub: string; plans: PricePlan[]; cycle: Cycle; audience: "student" | "school" }) {
  if (!plans.length) return null;
  const n = Math.min(plans.length, 3);
  return (
    <section className="[section+&]:mt-[88px] max-md:[section+&]:mt-16" aria-labelledby={id}>
      <div className="mb-10 flex flex-col items-center text-center">
        <p className={eyebrowClass()}>{sub}</p>
        <h2 id={id} className="m-0 mb-2 font-sans text-[26px] leading-[1.3] font-extrabold tracking-[-.02em] text-ink transition-none">{title}</h2>
      </div>
      <div
        className={cx(
          "grid items-stretch gap-6 *:min-w-0",
          PLANS[n],
          "max-lg:max-w-none max-lg:grid-cols-2 max-md:mx-auto max-md:max-w-[480px] max-md:grid-cols-1",
          ODD_LAST,
        )}
      >
        {plans.map((plan, i) => <PlanCard key={plan.id ?? i} plan={plan} cycle={cycle} audience={audience} />)}
      </div>
      {plans.length > 1 && <Compare plans={plans} cycle={cycle} title={`Compare ${audience} plans`} />}
    </section>
  );
}

/** Side-by-side table under a plan group (not in legacy, 2026-11-29): prices, trial and every feature line. */
function Compare({ plans, cycle, title }: { plans: PricePlan[]; cycle: Cycle; title: string }) {
  const rows = featureMatrix(plans);
  // Plans whose lists share no line (each written on its own) would read as "missing everything else".
  if (!rows.some((r) => r.has.filter(Boolean).length > 1) && !plans.some((p) => limitLines(p).length)) return null;
  const cell = "border-t border-line-2 px-2 py-3 text-center sm:px-4";
  const yes = <Icon name="check" size={18} className="mx-auto text-[#1f7a4d]" />;
  const no = <span className="text-muted" aria-label="Not included">–</span>;
  return (
    <details className="group mx-auto mt-12 max-w-[960px] rounded-lg border border-line bg-white shadow-sm" open>
      <summary className={cx("flex cursor-pointer list-none items-center justify-between gap-3 rounded-lg px-6 py-4 font-sans text-[17px] font-extrabold text-ink", FOCUS_BUTTON)}>
        {title}
        <Icon name="chevronDown" size={18} className="transition group-open:rotate-180" />
      </summary>
      <div className="overflow-x-auto">
        <table className="w-full border-collapse font-sans text-[13px] sm:text-[14.5px] text-body">
          <thead>
            <tr>
              <th scope="col" className="px-4 py-3 text-left text-[12px] sm:px-6 font-extrabold tracking-[.1em] text-muted uppercase">Feature</th>
              {plans.map((p) => (
                <th key={p.id} scope="col" className="px-2 py-3 text-center font-extrabold text-ink sm:px-4">
                  {p.name}
                  {p.is_featured && <span className="mt-1 block text-[11px] font-bold tracking-[.08em] text-maroon uppercase">Most popular</span>}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            <tr>
              <th scope="row" className="border-t border-line-2 px-4 py-3 text-left sm:px-6 font-semibold">Price ({cycle === "yearly" ? "per year" : "per month"})</th>
              {plans.map((p) => <td key={p.id} className={cx(cell, "font-bold text-ink tabular-nums")}>₹{INR.format(cycle === "yearly" ? p.yearly_price : p.monthly_price)}</td>)}
            </tr>
            <tr>
              <th scope="row" className="border-t border-line-2 px-4 py-3 text-left sm:px-6 font-semibold">Yearly saving</th>
              {plans.map((p) => <td key={p.id} className={cell}>{yearlySavingPct(p) ? `${yearlySavingPct(p)}%` : no}</td>)}
            </tr>
            <tr>
              <th scope="row" className="border-t border-line-2 px-4 py-3 text-left sm:px-6 font-semibold">Free trial</th>
              {plans.map((p) => <td key={p.id} className={cell}>{p.trial_days ? `${p.trial_days} days` : no}</td>)}
            </tr>
            {LIMIT_ROWS.filter(([key]) => plans.some((p) => p[key])).map(([key, label]) => (
              <tr key={key}>
                <th scope="row" className="border-t border-line-2 px-4 py-3 text-left sm:px-6 font-semibold">{label}</th>
                {plans.map((p) => <td key={p.id} className={cx(cell, "tabular-nums")}>{p[key] ? `${p[key] === 1 ? "" : "Up to "}${INR.format(p[key])}` : <span className="text-muted">Ask us</span>}</td>)}
              </tr>
            ))}
            {rows.map((r) => (
              <tr key={r.feature}>
                <th scope="row" className="border-t border-line-2 px-4 py-3 text-left sm:px-6 font-normal">{r.feature}</th>
                {r.has.map((h, i) => <td key={plans[i].id} className={cell}>{h ? <>{yes}<span className="sr-only">Included</span></> : no}</td>)}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </details>
  );
}

/**
 * Pricing page plans with the monthly / yearly switch (legacy pricing.blade.php
 * inline script: swaps each price, the "/month" label and the sign-up links'
 * `cycle` parameter). Redesigned in 2026, not in legacy: React state instead of
 * DOM rewriting, aria-pressed toggle, Indian digit grouping. Tailwind since the
 * migration's phase 2 (was `.bp-plan*` / `.bp-toggle` in site-ui.css). One difference
 * from the legacy cascade: hovering the featured plan no longer drops it from its 12px lift
 * (a `.bh-page article:hover { transform: none }` rule cancelled it); no card moves on hover.
 */
export function PricingPlans({ individual, school }: { individual: PricePlan[]; school: PricePlan[] }) {
  const [cycle, setCycle] = useState<Cycle>("monthly");
  // Legacy hard-coded "SAVE 16%"; the real saving differs by plan (not in legacy).
  const bestSaving = maxYearlySavingPct([...individual, ...school]);
  const toggle = (on: boolean) =>
    cx(
      "inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-full border-0 px-[22px] font-sans text-[15px] leading-none font-bold [transition:background_.2s,color_.2s,box-shadow_.2s]",
      on ? "bg-grad-maroon text-white shadow-[0_8px_18px_-8px_rgba(92,26,38,.6)]" : "bg-transparent text-body hover:text-maroon",
      FOCUS_BUTTON,
    );
  return (
    <>
      <div className="mb-14 flex justify-center">
        <div className="inline-flex gap-1 rounded-full border border-line-2 bg-white p-1.5 shadow-sm" role="group" aria-label="Billing cycle">
          <button type="button" aria-pressed={cycle === "monthly"} onClick={() => setCycle("monthly")} className={toggle(cycle === "monthly")}>Monthly</button>
          <button type="button" aria-pressed={cycle === "yearly"} onClick={() => setCycle("yearly")} className={toggle(cycle === "yearly")}>
            Yearly {bestSaving > 0 && <span className={badge("success", "px-2 py-[3px] text-[10.5px]")}>SAVE UP TO {bestSaving}%</span>}
          </button>
        </div>
      </div>
      <Group id="plans-students" title="For Students" sub="Individual plans" plans={individual} cycle={cycle} audience="student" />
      <Group id="plans-schools" title="For Schools" sub="School plans" plans={school} cycle={cycle} audience="school" />
    </>
  );
}
