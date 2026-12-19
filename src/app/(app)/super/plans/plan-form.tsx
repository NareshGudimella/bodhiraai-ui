"use client";

import { Select } from "@/components/select";
import { useActionState, useState } from "react";
import { Field, FormMessage, inputClass } from "@/components/form";
import Link from "next/link";
import type { ReactNode } from "react";
import { buttonClass, secondaryButtonClass } from "@/components/ui";
import { savePlan } from "@/lib/super-actions";
import { L, N, PLAN_KEY_PATTERN, numberProps } from "@/lib/input-limits";
import { CountedTextarea } from "@/components/counted-textarea";
import { LIMIT_ROWS, limitLines } from "@/lib/plan-limits";
import { yearlySaving } from "./plan-usage";

type Key = "key" | "audience" | "name" | "tagline" | "description" | "features" | "monthly_price" | "yearly_price" | "trial_days" | "is_featured" | "is_active" | "sort_order" | "max_teachers" | "max_students" | "max_branches";
type Values = Partial<Record<Key, string>>;

const rupees = (n: number) => `₹${Math.round(n).toLocaleString("en-IN")}`;
/** The typed limits as numbers; only school plans have them. */
const limitsOf = (v: Values) =>
  v.audience === "school" ? Object.fromEntries(LIMIT_ROWS.map(([k]) => [k, Number(v[k]) || null])) : {};
const lines = (s?: string) => (s ?? "").split("\n").map((l) => l.trim()).filter(Boolean);

/** A numbered block of the plan form (not in legacy: presentation only). */
function Section({ n, title, hint, children }: { n: number; title: string; hint?: string; children: ReactNode }) {
  const id = `plan-${title.toLowerCase()}`;
  return (
    <div role="group" aria-labelledby={id} className="grid gap-4 px-6 py-6 lg:grid-cols-[13rem_minmax(0,1fr)] lg:gap-10">
      <div className="flex items-start gap-3">
        <span aria-hidden className="grid size-7 shrink-0 place-items-center rounded-full bg-primary-light text-xs font-semibold text-brand ring-1 ring-inset ring-line">{n}</span>
        <div>
          <h2 id={id} className="text-sm font-semibold text-ink">{title}</h2>
          {hint && <p className="mt-0.5 text-xs leading-relaxed text-ink-3">{hint}</p>}
        </div>
      </div>
      <div className="min-w-0 space-y-4">{children}</div>
    </div>
  );
}

/** How the plan's card reads on the pricing page and paywall, from what is typed now. */
function Preview({ v }: { v: Values }) {
  const monthly = Number(v.monthly_price) || 0;
  const yearly = Number(v.yearly_price) || 0;
  const trial = Number(v.trial_days) || 0;
  const off = yearlySaving(monthly, yearly);
  const featured = v.is_featured === "1";
  const features = [...limitLines(limitsOf(v)), ...lines(v.features)];
  return (
    <div className={`relative overflow-hidden rounded-2xl bg-card p-5 shadow-card ring-1 ${featured ? "ring-2 ring-brand" : "ring-line"} ${v.is_active === "0" ? "opacity-70" : ""}`}>
      {featured && <span className="absolute right-4 top-0 rounded-b-md bg-brand px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-on-brand">Most popular</span>}
      <p className="text-[11px] font-semibold uppercase tracking-wider text-ink-3">{v.audience === "school" ? "For institutions" : "For students"}</p>
      <p className="mt-1 truncate pr-20 text-lg font-semibold text-ink">{v.name || <span className="text-ink-3">Plan name</span>}</p>
      {v.tagline && <p className="text-[13px] text-ink-2">{v.tagline}</p>}
      <p className="mt-4 flex items-baseline gap-1">
        <span className="text-3xl font-semibold tabular-nums tracking-tight text-ink">{monthly ? rupees(monthly) : "Free"}</span>
        {monthly > 0 && <span className="text-xs text-ink-3">/month</span>}
      </p>
      <p className="mt-1 flex flex-wrap items-center gap-1.5 text-xs tabular-nums text-ink-3">
        {yearly > 0 && <span>or {rupees(yearly)}/year</span>}
        {off > 0 && <span className="rounded-full bg-success/10 px-1.5 py-0.5 text-[10px] font-semibold text-success">Save {off}%</span>}
      </p>
      {v.description && <p className="mt-3 line-clamp-3 text-xs leading-relaxed text-ink-2">{v.description}</p>}
      {features.length > 0 && (
        <ul className="mt-4 space-y-1.5 border-t border-line pt-4 text-xs text-ink-2">
          {features.map((f, i) => (
            <li key={i} className="flex gap-2">
              <svg aria-hidden viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="mt-px size-3.5 shrink-0 text-success"><path d="m5 10.5 3 3 7-7" /></svg>
              <span className="min-w-0">{f}</span>
            </li>
          ))}
        </ul>
      )}
      <span aria-hidden className="mt-5 block rounded-lg bg-brand py-2 text-center text-sm font-semibold text-on-brand">{trial ? `Start ${trial}-day free trial` : "Choose plan"}</span>
    </div>
  );
}

/** Pricing sanity checks shown next to the preview. */
function Checks({ v }: { v: Values }) {
  const monthly = Number(v.monthly_price) || 0;
  const yearly = Number(v.yearly_price) || 0;
  const items: [boolean, string][] = [
    [!!v.name?.trim(), "Has a name"],
    [!!v.tagline?.trim(), "Has a tagline for the card"],
    [lines(v.features).length >= 3, `${lines(v.features).length} feature lines (3+ reads best)`],
    [monthly === 0 || yearly === 0 || yearly < monthly * 12, yearly >= monthly * 12 && monthly > 0 ? "Yearly costs more than 12 months" : "Yearly is cheaper than 12 months"],
  ];
  return (
    <ul className="space-y-2 rounded-2xl bg-card p-4 text-xs shadow-card ring-1 ring-line">
      <li className="pb-1 text-[11px] font-semibold uppercase tracking-wider text-ink-3">Checklist</li>
      {items.map(([ok, label]) => (
        <li key={label} className="flex items-center gap-2">
          <span aria-hidden className={`grid size-4 place-items-center rounded-full text-[10px] font-bold ${ok ? "bg-success/15 text-success" : "bg-warning-light text-warning"}`}>{ok ? "✓" : "!"}</span>
          <span className={ok ? "text-ink-2" : "font-medium text-warning"}>{label}</span>
        </li>
      ))}
    </ul>
  );
}

/** `side`: extra server-rendered panels under the preview (live usage on the edit page). */
export function PlanForm({ id, initial = {}, side, onCancel }: { id?: number; initial?: Values; side?: ReactNode; onCancel?: () => void }) {
  const [state, action, pending] = useActionState(savePlan.bind(null, id ?? null), undefined);
  const e = state?.errors ?? {};
  const v: Values = { ...initial, ...state?.values };
  const [live, setLive] = useState<Values>(v);
  const monthly = Number(live.monthly_price) || 0;
  const yearly = Number(live.yearly_price) || 0;
  const off = yearlySaving(monthly, yearly);
  const money = (name: Key, label: string, max: number, hint?: string) => (
    <Field label={label} error={e[name]} hint={hint}>
      <div className="relative">
        <span aria-hidden className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sm text-ink-3">₹</span>
        <input name={name} {...numberProps([0, max])} required defaultValue={v[name] ?? "0"} className={`${inputClass} pl-7 tabular-nums`} />
      </div>
    </Field>
  );
  const num = (name: Key, label: string, max: number, hint?: string) => (
    <Field label={label} error={e[name]} hint={hint}>
      <input name={name} {...numberProps([0, max])} defaultValue={v[name] ?? "0"} className={`${inputClass} tabular-nums`} />
    </Field>
  );
  return (
    <form
      action={action}
      key={JSON.stringify(v)}
      onChange={(ev) => setLive(Object.fromEntries(new FormData(ev.currentTarget)) as Values)}
      className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_24rem] [&>*]:min-w-0"
    >
      <section aria-label="Plan settings" className="rounded-2xl bg-card shadow-card ring-1 ring-line">
        <div className="divide-y divide-line">
          <Section n={1} title="Basics" hint="Who the plan is for and how it is named on the pricing page.">
            <div className="grid gap-4 sm:grid-cols-2 [&>*]:min-w-0">
              <Field label="Name" error={e.name}><input name="name" required maxLength={100} defaultValue={v.name} placeholder="e.g. Individual Premium" className={inputClass} /></Field>
              <Field label="Audience" error={e.audience}>
                <Select name="audience" required defaultValue={v.audience ?? "individual"} className={inputClass}>
                  <option value="individual">Individual (students)</option>
                  <option value="school">School (institutions)</option>
                </Select>
              </Field>
              <Field label="Tagline" error={e.tagline} hint="One line under the name"><input name="tagline" maxLength={200} defaultValue={v.tagline} placeholder="e.g. Everything, plus the AI tutor" className={inputClass} /></Field>
              <Field label="Key" error={e.key} hint="Lowercase, digits and _. Blank: made from the name">
                <input name="key" maxLength={50} pattern={PLAN_KEY_PATTERN} title="Lowercase letters, digits and _" defaultValue={v.key} className={`${inputClass} font-mono text-sm`} />
              </Field>
            </div>
            <Field label="Description" error={e.description}><CountedTextarea name="description" rows={2} maxLength={L.description} defaultValue={v.description} className={inputClass} /></Field>
          </Section>
          <Section n={2} title="Pricing" hint="Whole rupees. Checkout charges these; the yearly saving is worked out for you.">
            <div className="grid gap-4 sm:grid-cols-2 [&>*]:min-w-0">
              {money("monthly_price", "Monthly price", 9999999, monthly ? `${rupees(monthly * 12)} over 12 months` : "0 makes the plan free")}
              {money("yearly_price", "Yearly price", 99999999,
                yearly && monthly ? (yearly >= monthly * 12 ? "More than paying monthly for a year" : `${rupees(yearly / 12)}/month billed yearly · saves ${off}%`) : undefined)}
            </div>
            <div className="grid gap-4 sm:grid-cols-2 [&>*]:min-w-0">
              {num("trial_days", "Trial days", 90, "Free days before the first charge (0 = none)")}
              {num("sort_order", "Sort order", N.sortOrder[1], "Lower shows first on the pricing page")}
            </div>
          </Section>
          {/* not in legacy (2026-12-19): enforced, not just shown: an institution that moves to the plan gets these. */}
          <div className={live.audience === "school" ? "" : "hidden"}>
            <Section n={3} title="Limits" hint="How many people and branches an institution on this plan can add. Shown on the plan's card.">
              <div className="grid gap-4 sm:grid-cols-3 [&>*]:min-w-0">
                {LIMIT_ROWS.map(([key, label]) => (
                  <Field key={key} label={label} error={e[key]} hint={id ? "Blank: not shown" : undefined}>
                    <input name={key} required={!id && live.audience === "school"} {...numberProps([1, key === "max_branches" ? 1000 : N[key === "max_teachers" ? "maxTeachers" : "maxStudents"][1]])} defaultValue={v[key] ?? ""} className={`${inputClass} tabular-nums`} />
                  </Field>
                ))}
              </div>
              <p className="text-xs leading-relaxed text-ink-3">
                These apply when an institution moves to this plan. Institutions already on it keep their current limits; change those on the institution&apos;s page.
              </p>
            </Section>
          </div>
          <Section n={live.audience === "school" ? 4 : 3} title="Features" hint="The checklist on the plan's card, one line each.">
            <Field label="Features" error={e.features} hint={`${lines(live.features).length} lines · one per line`}>
              <CountedTextarea name="features" rows={6} maxLength={5000} defaultValue={v.features} className={inputClass} />
            </Field>
          </Section>
          <Section n={live.audience === "school" ? 5 : 4} title="Visibility" hint="Featured plans are highlighted; hidden plans leave the pricing page.">
            <div className="grid gap-4 sm:grid-cols-2 [&>*]:min-w-0">
              <Field label="Featured" error={e.is_featured}>
                <Select name="is_featured" defaultValue={v.is_featured ?? "0"} className={inputClass}>
                  <option value="0">No</option>
                  <option value="1">Yes, highlight it</option>
                </Select>
              </Field>
              <Field label="Status" error={e.is_active}>
                <Select name="is_active" defaultValue={v.is_active ?? "1"} className={inputClass}>
                  <option value="1">Live</option>
                  <option value="0">Hidden</option>
                </Select>
              </Field>
            </div>
          </Section>
        </div>
        <div className="sticky bottom-0 z-10 space-y-3 rounded-b-2xl border-t border-line bg-card/95 px-6 py-4 backdrop-blur">
          <FormMessage state={state} />
          <div className="flex flex-wrap items-center justify-end gap-2">
            <p className="mr-auto text-xs text-ink-3">The pricing page, paywall and checkout read these.</p>
            {onCancel ? <button type="button" onClick={onCancel} className={secondaryButtonClass}>Cancel</button> : <Link href="/app/plans" className={secondaryButtonClass}>Cancel</Link>}
            <button disabled={pending} className={buttonClass}>{pending ? "Saving…" : id ? "Save plan" : "Create plan"}</button>
          </div>
        </div>
      </section>
      <aside aria-label="Live preview" className="space-y-4 xl:sticky xl:top-6">
        <p className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-wider text-ink-3">
          <span className="size-1.5 rounded-full bg-success" /> Live preview
        </p>
        <Preview v={live} />
        <Checks v={live} />
        {side}
      </aside>
    </form>
  );
}

function Row({ label, children, wide = false }: { label: string; children: ReactNode; wide?: boolean }) {
  return (
    <div className={wide ? "sm:col-span-2" : ""}>
      <dt className="text-xs text-ink-3">{label}</dt>
      <dd className="mt-0.5 break-words text-sm text-ink">{children}</dd>
    </div>
  );
}

/** not in legacy: an existing plan read-only first; Edit opens PlanForm, Cancel comes back here unsaved. */
export function PlanDetails({ id, initial, side }: { id: number; initial: Values; side?: ReactNode }) {
  const [editing, setEditing] = useState(false);
  if (editing) return <PlanForm id={id} initial={initial} side={side} onCancel={() => setEditing(false)} />;
  const v = initial;
  const monthly = Number(v.monthly_price) || 0;
  const yearly = Number(v.yearly_price) || 0;
  const trial = Number(v.trial_days) || 0;
  const off = yearlySaving(monthly, yearly);
  const features = lines(v.features);
  const muted = <span className="text-ink-3">Not set</span>;
  return (
    <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_24rem] [&>*]:min-w-0">
      <section aria-labelledby="plan-details" className="rounded-2xl bg-card shadow-card ring-1 ring-line">
        <div className="flex items-start justify-between gap-3 border-b border-line px-6 py-4">
          <div>
            <h2 id="plan-details" className="text-base font-semibold text-ink">Plan details</h2>
            <p className="mt-0.5 text-xs text-ink-3">What the pricing page, paywall and checkout show for this plan.</p>
          </div>
          <button type="button" onClick={() => setEditing(true)} className={`${buttonClass} shrink-0`}>
            <svg aria-hidden viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="mr-1.5 inline size-4 align-[-3px]"><path d="M13.5 3.5l3 3L7 16H4v-3l9.5-9.5Z" /></svg>
            Edit plan
          </button>
        </div>
        <div className="divide-y divide-line">
          <Section n={1} title="Basics" hint="Who the plan is for and how it is named.">
            <dl className="grid gap-x-6 gap-y-4 sm:grid-cols-2">
              <Row label="Name">{v.name || muted}</Row>
              <Row label="Audience">{v.audience === "school" ? "School (institutions)" : "Individual (students)"}</Row>
              <Row label="Tagline">{v.tagline || muted}</Row>
              <Row label="Key"><span className="rounded-md bg-page px-1.5 py-0.5 font-mono text-xs ring-1 ring-inset ring-line">{v.key}</span></Row>
              <Row label="Description" wide>{v.description ? <span className="leading-relaxed text-ink-2">{v.description}</span> : muted}</Row>
            </dl>
          </Section>
          <Section n={2} title="Pricing" hint="Whole rupees, as checkout charges them.">
            <dl className="grid gap-x-6 gap-y-4 sm:grid-cols-2">
              <Row label="Monthly price">
                <span className="text-lg font-semibold tabular-nums">{monthly ? rupees(monthly) : "Free"}</span>
                {monthly > 0 && <span className="block text-xs text-ink-3">{rupees(monthly * 12)} over 12 months</span>}
              </Row>
              <Row label="Yearly price">
                <span className="text-lg font-semibold tabular-nums">{yearly ? rupees(yearly) : "—"}</span>
                {off > 0 && <span className="ml-2 rounded-full bg-success/10 px-1.5 py-0.5 text-[10px] font-semibold text-success">Saves {off}%</span>}
                {yearly > 0 && monthly > 0 && <span className="block text-xs text-ink-3">{rupees(yearly / 12)}/month billed yearly</span>}
              </Row>
              <Row label="Free trial">{trial ? `${trial} days before the first charge` : <span className="text-ink-3">No trial</span>}</Row>
              <Row label="Sort order"><span className="tabular-nums">{v.sort_order ?? "0"}</span> <span className="text-xs text-ink-3">(lower shows first)</span></Row>
            </dl>
          </Section>
          {v.audience === "school" && (
            <Section n={3} title="Limits" hint="How many people and branches an institution on this plan can add.">
              <dl className="grid gap-x-6 gap-y-4 sm:grid-cols-3">
                {LIMIT_ROWS.map(([key, label]) => (
                  <Row key={key} label={label}>{v[key] ? <span className="text-lg font-semibold tabular-nums">{Number(v[key]).toLocaleString("en-IN")}</span> : muted}</Row>
                ))}
              </dl>
            </Section>
          )}
          <Section n={v.audience === "school" ? 4 : 3} title="Features" hint="The checklist on the plan's card.">
            {features.length ? (
              <ul className="grid gap-2 text-sm text-ink-2 sm:grid-cols-2">
                {features.map((f, i) => (
                  <li key={i} className="flex gap-2 rounded-lg bg-page/50 px-3 py-2 ring-1 ring-inset ring-line">
                    <svg aria-hidden viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="mt-0.5 size-4 shrink-0 text-success"><path d="m5 10.5 3 3 7-7" /></svg>
                    <span className="min-w-0">{f}</span>
                  </li>
                ))}
              </ul>
            ) : <p className="text-sm text-ink-3">No features listed.</p>}
          </Section>
          <Section n={v.audience === "school" ? 5 : 4} title="Visibility" hint="Featured plans are highlighted; hidden plans leave the pricing page.">
            <dl className="grid gap-x-6 gap-y-4 sm:grid-cols-2">
              <Row label="Featured">{v.is_featured === "1" ? <span className="font-medium text-brand">★ Highlighted</span> : <span className="text-ink-2">No</span>}</Row>
              <Row label="Status">
                <span className="inline-flex items-center gap-1.5">
                  <span aria-hidden className={`size-2 rounded-full ${v.is_active === "0" ? "bg-ink-3" : "bg-success"}`} />
                  {v.is_active === "0" ? "Hidden" : "Live on the pricing page"}
                </span>
              </Row>
            </dl>
          </Section>
        </div>
      </section>
      <aside aria-label="Card preview" className="space-y-4 xl:sticky xl:top-6">
        <p className="text-[11px] font-semibold uppercase tracking-wider text-ink-3">How customers see it</p>
        <Preview v={v} />
        {side}
      </aside>
    </div>
  );
}
